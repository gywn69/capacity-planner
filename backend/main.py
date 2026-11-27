"""FastAPI application serving frozen Phase 6 inference, evidence datasets, and static SPA."""

from __future__ import annotations

import json
import math
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .engine_service import (
    EngineUnavailableError,
    get_health,
    get_presets,
    get_schema,
    init_engine,
    run_inference,
)
from .evidence_registry import (
    get_benchmarks,
    get_download_path,
    list_evidence_registry,
    read_csv_dataset,
)
from .schemas import ForecastRequest

ROOT_DIR = Path(__file__).resolve().parents[1]
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"


class FiniteJSONResponse(JSONResponse):
    """Strict JSON response prohibiting NaN or Infinity serialization."""

    def render(self, content: Any) -> bytes:
        return json.dumps(
            content,
            ensure_ascii=False,
            allow_nan=False,
            separators=(",", ":"),
        ).encode("utf-8")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_engine()
    yield


app = FastAPI(
    title="Capacity Planner V2 API",
    version="2.0.0",
    default_response_class=FiniteJSONResponse,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def _sanitize_json_value(value: Any) -> Any:
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    if isinstance(value, dict):
        return {k: _sanitize_json_value(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_sanitize_json_value(v) for v in value]
    if isinstance(value, Exception):
        return str(value)
    return value


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError) -> FiniteJSONResponse:
    safe_errors = _sanitize_json_value(exc.errors())
    return FiniteJSONResponse(
        status_code=422,
        content={
            "detail": safe_errors,
            "actual_decision": "HOLD",
        },
    )


@app.get("/api/health")
async def api_health() -> dict[str, Any]:
    return get_health()


@app.get("/api/presets")
async def api_presets() -> dict[str, Any]:
    return {"presets": get_presets()}


@app.get("/api/schema")
async def api_schema() -> dict[str, Any]:
    return get_schema()


@app.post("/api/forecast")
async def api_forecast(payload: ForecastRequest) -> dict[str, Any]:
    run_id = str(uuid.uuid4())
    params = payload.to_engine_dict()
    try:
        result = await run_inference(params)
    except EngineUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "error": "Frozen computational engine is unavailable.",
                "reason": str(exc),
                "run_id": run_id,
                "actual_decision": "HOLD",
            },
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": str(exc),
                "run_id": run_id,
                "actual_decision": "HOLD",
            },
        ) from exc
    except Exception as exc:  # pragma: no cover - defensive runtime guard
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Forecast execution failed unexpectedly.",
                "run_id": run_id,
                "actual_decision": "HOLD",
            },
        ) from exc

    return {
        "run_id": run_id,
        "evaluated_at_utc": datetime.now(timezone.utc).isoformat(),
        "engine_version": "phase6-locked",
        "input": params,
        "result": result,
    }


@app.get("/api/evidence")
async def api_evidence_list() -> dict[str, Any]:
    return {"items": list_evidence_registry()}


@app.get("/api/evidence/{name}")
async def api_evidence_detail(name: str) -> dict[str, Any]:
    try:
        return read_csv_dataset(name)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail={"error": f"Unknown evidence dataset: {name}"}) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail={"error": str(exc)}) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail={"error": str(exc)}) from exc


@app.get("/api/evidence/{name}/download")
async def api_evidence_download(name: str) -> FileResponse:
    try:
        path, filename = get_download_path(name)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail={"error": f"Unknown evidence artifact: {name}"}) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail={"error": str(exc)}) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail={"error": str(exc)}) from exc

    media_type = "application/zip" if path.suffix == ".zip" else "text/csv; charset=utf-8"
    return FileResponse(path=path, filename=filename, media_type=media_type)


@app.get("/api/benchmarks")
async def api_benchmarks() -> dict[str, Any]:
    return get_benchmarks()


if FRONTEND_DIST.exists() and (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/{full_path:path}", response_model=None)
async def spa_fallback(request: Request, full_path: str) -> Response:
    if full_path.startswith("api/") or full_path == "api":
        raise HTTPException(status_code=404, detail={"error": "API endpoint not found."})
    index_file = FRONTEND_DIST / "index.html"
    if not index_file.exists():
        return FiniteJSONResponse(
            status_code=200,
            content={
                "status": "api_only",
                "message": "Frontend bundle not yet built into frontend/dist. Start Vite dev server or run npm --prefix frontend run build.",
            },
        )
    candidate = (FRONTEND_DIST / full_path).resolve()
    if full_path and candidate.is_file() and candidate.is_relative_to(FRONTEND_DIST.resolve()):
        return FileResponse(candidate)
    return FileResponse(index_file)
