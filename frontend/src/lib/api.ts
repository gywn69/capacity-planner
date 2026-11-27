import type {
  BenchmarksResponse,
  EngineParams,
  EvidenceDatasetResponse,
  EvidenceRegistryItem,
  ForecastResponse,
  HealthResponse,
  PresetItem,
  SchemaResponse,
} from '../types/api';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      } else if (errBody?.detail?.error) {
        message = errBody.detail.error;
      } else if (Array.isArray(errBody?.detail)) {
        message = errBody.detail
          .map((d: { loc?: Array<string | number>; msg?: string }) => {
            const loc = Array.isArray(d.loc) ? d.loc.slice(1).join('.') : '';
            return loc ? `${loc}: ${d.msg}` : d.msg;
          })
          .filter(Boolean)
          .join('; ');
      }
    } catch {
      // Keep status text fallback when response body is not JSON.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getHealth: () => fetchJson<HealthResponse>('/api/health'),
  getPresets: () => fetchJson<{ presets: PresetItem[] }>('/api/presets'),
  getSchema: () => fetchJson<SchemaResponse>('/api/schema'),
  runForecast: (params: EngineParams) =>
    fetchJson<ForecastResponse>('/api/forecast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }),
  listEvidence: () => fetchJson<{ items: EvidenceRegistryItem[] }>('/api/evidence'),
  getEvidence: <T = Record<string, string | number | null>>(name: string) =>
    fetchJson<EvidenceDatasetResponse<T>>(`/api/evidence/${encodeURIComponent(name)}`),
  getBenchmarks: () => fetchJson<BenchmarksResponse>('/api/benchmarks'),
};
