"""Strict Pydantic schemas for the frozen Phase 6 20-key input contract."""

from __future__ import annotations

import math
from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

INPUT_KEYS: tuple[str, ...] = (
    "diam",
    "rop",
    "age",
    "load",
    "wash",
    "bulk",
    "route",
    "cap",
    "fill",
    "rate",
    "rate_prev",
    "eta",
    "transfer_rate",
    "booked",
    "wind",
    "wave",
    "wind_slope",
    "wave_slope",
    "wind_limit",
    "wave_limit",
)

POSITIVE_KEYS: tuple[str, ...] = (
    "diam",
    "rop",
    "wash",
    "bulk",
    "cap",
    "rate",
    "rate_prev",
    "transfer_rate",
    "booked",
    "wind_limit",
    "wave_limit",
)

NONNEGATIVE_KEYS: tuple[str, ...] = ("age", "fill", "eta", "wind", "wave")

SUPPORTED_ENVELOPES: tuple[tuple[float, float], ...] = ((12.0, 3.0), (15.0, 4.0))


class ForecastRequest(BaseModel):
    """Exact 20-key numeric contract matching engine/inference6.py."""

    model_config = ConfigDict(extra="forbid")

    diam: float
    rop: float
    age: float
    load: float
    wash: float
    bulk: float
    route: float
    cap: float
    fill: float
    rate: float
    rate_prev: float
    eta: float
    transfer_rate: float
    booked: float
    wind: float
    wave: float
    wind_slope: float
    wave_slope: float
    wind_limit: float
    wave_limit: float

    @field_validator("*", mode="before")
    @classmethod
    def _validate_finite_real(cls, value: Any) -> float:
        # Reject booleans explicitly because bool is a subclass of int in Python.
        if isinstance(value, bool) or value is None:
            raise ValueError("Value must be a finite number, not boolean or null.")
        if not isinstance(value, (int, float)):
            raise ValueError("Value must be a finite numeric value.")
        numeric = float(value)
        if not math.isfinite(numeric):
            raise ValueError("Value must be finite (NaN and Infinity are rejected).")
        return numeric

    @model_validator(mode="after")
    def _validate_physical_constraints(self) -> "ForecastRequest":
        for key in POSITIVE_KEYS:
            if getattr(self, key) <= 0.0:
                raise ValueError(f"{key} must be strictly greater than 0.")
        for key in NONNEGATIVE_KEYS:
            if getattr(self, key) < 0.0:
                raise ValueError(f"{key} must be greater than or equal to 0.")
        if self.fill >= self.cap:
            raise ValueError(
                "Invalid physical inputs: fill must be strictly less than cap; full inventory requires operator review, not this forecast."
            )
        if not (0.0 < self.load <= 1.0):
            raise ValueError("load must be in (0, 1].")
        if not (0.0 <= self.route <= 1.0):
            raise ValueError("route must be in [0, 1].")
        if (self.wind_limit, self.wave_limit) not in SUPPORTED_ENVELOPES:
            raise ValueError(
                "Only paired hypothetical envelopes (wind_limit=12, wave_limit=3) or (wind_limit=15, wave_limit=4) are supported."
            )
        return self

    def to_engine_dict(self) -> dict[str, float]:
        """Return exact 20-key dictionary ordered for inference6.infer."""
        return {key: float(getattr(self, key)) for key in INPUT_KEYS}
