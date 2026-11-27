import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import type {
  EngineKey,
  EngineParams,
  ForecastResponse,
  HealthResponse,
  HsseCriterion,
  HsseStatus,
  PresetItem,
  SchemaResponse,
  SensitivityAssumptions,
} from '../types/api';

const ENGINE_KEYS: EngineKey[] = [
  'diam',
  'rop',
  'age',
  'load',
  'wash',
  'bulk',
  'route',
  'cap',
  'fill',
  'rate',
  'rate_prev',
  'eta',
  'transfer_rate',
  'booked',
  'wind',
  'wave',
  'wind_slope',
  'wave_slope',
  'wind_limit',
  'wave_limit',
];

export const DEFAULT_SENSITIVITY: SensitivityAssumptions = {
  blockedCostMillionPerH: 4.0,
  blockedFuelLPerH: 60.0,
  co2KgPerL: 2.7,
  optionCosts: {
    baseline: 0.0,
    advance_2h: 0.5,
    reserve_2m3: 1.2,
    combined: 1.7,
  },
  optionFuels: {
    baseline: 0.0,
    advance_2h: 15.0,
    reserve_2m3: 20.0,
    combined: 35.0,
  },
};

export const INITIAL_HSSE_CRITERIA: HsseCriterion[] = [
  {
    id: 'stream_compatibility',
    label: 'Waste stream and receiver tank compatibility verified',
    requiredEvidence: 'Signed mud-lab / waste manifest matching skip or ISO tank specification',
    status: 'unknown',
  },
  {
    id: 'certified_equipment',
    label: 'Containment skips, hoses, and transfer pump certified',
    requiredEvidence: 'Current LOLER / pressure test certificate and pre-transfer inspection log',
    status: 'unknown',
  },
  {
    id: 'usable_capacity',
    label: 'Actual usable vessel and rig buffer capacity confirmed',
    requiredEvidence: 'Physical tank soundings (m3) and verified vessel deck/ISO slot confirmation',
    status: 'unknown',
  },
  {
    id: 'weather_dp_window',
    label: 'Issued marine forecast and vessel DP clearance confirmed',
    requiredEvidence: 'Master / OIM signed DP capability and crane/hose operating window',
    status: 'unknown',
  },
  {
    id: 'lifting_exposure',
    label: 'Crane lifts, deck handling, and transfer exposure reviewed',
    requiredEvidence: 'JSA / lifting plan with banksman and exclusion-zone sign-off',
    status: 'unknown',
  },
  {
    id: 'crew_readiness',
    label: 'Rig and vessel deck crew briefed and ready for transfer',
    requiredEvidence: 'Toolbox talk attendance and VHF communication channel check',
    status: 'unknown',
  },
  {
    id: 'pic_authorization',
    label: 'OIM, Offshore Logistics Lead, and HSSE PIC formal authorization',
    requiredEvidence: 'Permit to Work / signed operational release (always required; sandbox cannot authorize)',
    status: 'unknown',
  },
];

export interface GeologyCalcContext {
  source: 'scenario_defaults' | 'historical_interval';
  caseId?: string;
  intervalSourceId?: string;
  depthSpanLabel?: string;
}

interface ScenarioContextValue {
  health: HealthResponse | null;
  presets: PresetItem[];
  schema: SchemaResponse | null;
  bootError: string | null;
  isBooting: boolean;
  activePresetId: string;
  draftParams: EngineParams | null;
  lastRun: ForecastResponse | null;
  isRunning: boolean;
  forecastError: string | null;
  isStale: boolean;
  geologyContext: GeologyCalcContext;
  sensitivity: SensitivityAssumptions;
  hsseChecklist: HsseCriterion[];
  lastActionNote: string | null;
  clearActionNote: () => void;
  retryBoot: () => void;
  loadPreset: (presetId: string) => void;
  updateDraftField: (key: EngineKey, value: number) => void;
  updateDraftEnvelope: (windLimit: number, waveLimit: number) => void;
  resetToPreset: () => void;
  importScenarioJson: (rawJson: string) => { ok: boolean; error?: string };
  runForecast: (overrideParams?: EngineParams) => Promise<void>;
  applyEstimatedRate: (rate: number, meta: { diam: number; rop: number; sourceLabel: string }) => void;
  setGeologyContext: (ctx: GeologyCalcContext) => void;
  setSensitivity: React.Dispatch<React.SetStateAction<SensitivityAssumptions>>;
  resetSensitivity: () => void;
  setCriterionStatus: (id: string, status: HsseStatus) => void;
  resetHsseChecklist: () => void;
}

const ScenarioContext = createContext<ScenarioContextValue | null>(null);

export function paramsDiffer(a: EngineParams | null, b: EngineParams | null): boolean {
  if (!a || !b) return false;
  return ENGINE_KEYS.some((key) => {
    const av = a[key];
    const bv = b[key];
    if (!Number.isFinite(av) || !Number.isFinite(bv)) return true;
    return Math.abs(av - bv) > 1e-12;
  });
}

export function validateDraftParams(params: EngineParams): string | null {
  for (const key of ENGINE_KEYS) {
    if (typeof params[key] !== 'number' || !Number.isFinite(params[key])) {
      return `${key} must be a finite numeric value.`;
    }
  }
  const pos: EngineKey[] = [
    'diam',
    'rop',
    'wash',
    'bulk',
    'cap',
    'rate',
    'rate_prev',
    'transfer_rate',
    'booked',
    'wind_limit',
    'wave_limit',
  ];
  for (const key of pos) {
    if (params[key] <= 0) {
      return `${key} must be greater than 0.`;
    }
  }
  const nonneg: EngineKey[] = ['age', 'fill', 'eta', 'wind', 'wave'];
  for (const key of nonneg) {
    if (params[key] < 0) {
      return `${key} must be 0 or greater.`;
    }
  }
  if (params.fill >= params.cap) {
    return 'Invalid physical inputs: current synthetic fill must be strictly less than nominal capacity (fill < cap). Full inventory requires operator review, not this forecast.';
  }
  if (!(params.load > 0 && params.load <= 1)) {
    return 'load must be within (0, 1].';
  }
  if (!(params.route >= 0 && params.route <= 1)) {
    return 'route must be within [0, 1].';
  }
  const isPairA = Math.abs(params.wind_limit - 12) < 1e-9 && Math.abs(params.wave_limit - 3) < 1e-9;
  const isPairB = Math.abs(params.wind_limit - 15) < 1e-9 && Math.abs(params.wave_limit - 4) < 1e-9;
  if (!isPairA && !isPairB) {
    return 'Only paired hypothetical envelopes (12 m/s, 3 m Hs) or (15 m/s, 4 m Hs) are supported.';
  }
  return null;
}

export const ScenarioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [presets, setPresets] = useState<PresetItem[]>([]);
  const [schema, setSchema] = useState<SchemaResponse | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [isBooting, setIsBooting] = useState(true);

  const [activePresetId, setActivePresetId] = useState<string>('in_support_f15');
  const [draftParams, setDraftParams] = useState<EngineParams | null>(null);
  const [lastRun, setLastRun] = useState<ForecastResponse | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [geologyContext, setGeologyContext] = useState<GeologyCalcContext>({ source: 'scenario_defaults' });
  const [sensitivity, setSensitivity] = useState<SensitivityAssumptions>(DEFAULT_SENSITIVITY);
  const [hsseChecklist, setHsseChecklist] = useState<HsseCriterion[]>(INITIAL_HSSE_CRITERIA);
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);

  const inFlightRef = useRef(false);

  const executeForecast = useCallback(async (params: EngineParams) => {
    if (inFlightRef.current) return;
    const clientErr = validateDraftParams(params);
    if (clientErr) {
      setForecastError(clientErr);
      return;
    }
    inFlightRef.current = true;
    setIsRunning(true);
    setForecastError(null);
    try {
      const response = await api.runForecast(params);
      setLastRun(response);
      setForecastError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Forecast request failed.';
      setForecastError(msg);
    } finally {
      inFlightRef.current = false;
      setIsRunning(false);
    }
  }, []);

  const boot = useCallback(async () => {
    setIsBooting(true);
    setBootError(null);
    try {
      const [h, p, s] = await Promise.all([api.getHealth(), api.getPresets(), api.getSchema()]);
      setHealth(h);
      setPresets(p.presets);
      setSchema(s);
      const initialPreset = p.presets.find((item) => item.id === 'in_support_f15') ?? p.presets[0];
      if (initialPreset) {
        const cloned = { ...initialPreset.params };
        setActivePresetId(initialPreset.id);
        setDraftParams(cloned);
        await executeForecast(cloned);
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Failed to connect to local Capacity Planner API.');
    } finally {
      setIsBooting(false);
    }
  }, [executeForecast]);

  useEffect(() => {
    void boot();
  }, [boot]);

  const loadPreset = useCallback(
    (presetId: string) => {
      const found = presets.find((p) => p.id === presetId);
      if (!found) return;
      setActivePresetId(found.id);
      setDraftParams({ ...found.params });
      setForecastError(null);
      setGeologyContext({ source: 'scenario_defaults' });
      setLastActionNote(`Loaded preset "${found.label}" into draft. Click Run forecast to evaluate.`);
    },
    [presets]
  );

  const updateDraftField = useCallback((key: EngineKey, value: number) => {
    setDraftParams((prev) => (prev ? { ...prev, [key]: value } : prev));
    setForecastError(null);
  }, []);

  const updateDraftEnvelope = useCallback((windLimit: number, waveLimit: number) => {
    setDraftParams((prev) => (prev ? { ...prev, wind_limit: windLimit, wave_limit: waveLimit } : prev));
    setForecastError(null);
  }, []);

  const resetToPreset = useCallback(() => {
    const found = presets.find((p) => p.id === activePresetId) ?? presets[0];
    if (!found) return;
    setDraftParams({ ...found.params });
    setForecastError(null);
    setGeologyContext({ source: 'scenario_defaults' });
    setLastActionNote(`Draft reset to exact fixture "${found.label}".`);
  }, [activePresetId, presets]);

  const importScenarioJson = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'Invalid JSON syntax. Check commas, quotes, and brackets.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'JSON root must be an object containing the exact 20 engine keys.' };
    }
    const obj = parsed as Record<string, unknown>;
    const candidate = obj.input && typeof obj.input === 'object' ? (obj.input as Record<string, unknown>) : obj;
    const candidateKeys = Object.keys(candidate);
    const missing = ENGINE_KEYS.filter((k) => !(k in candidate));
    const extra = candidateKeys.filter((k) => !ENGINE_KEYS.includes(k as EngineKey));
    if (missing.length > 0 || extra.length > 0) {
      const parts: string[] = [];
      if (missing.length > 0) parts.push(`Missing keys: ${missing.join(', ')}`);
      if (extra.length > 0) parts.push(`Unexpected keys: ${extra.join(', ')}`);
      return { ok: false, error: parts.join('. ') };
    }
    const nextParams = {} as EngineParams;
    for (const key of ENGINE_KEYS) {
      const raw = candidate[key];
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        return { ok: false, error: `Key "${key}" must be a finite number (booleans, strings, and null are rejected).` };
      }
      nextParams[key] = raw;
    }
    const constraintErr = validateDraftParams(nextParams);
    if (constraintErr) {
      return { ok: false, error: constraintErr };
    }
    setDraftParams(nextParams);
    setForecastError(null);
    setLastActionNote('Imported valid 20-key scenario into draft. Click Run forecast to evaluate.');
    return { ok: true };
  }, []);

  const runForecast = useCallback(
    async (overrideParams?: EngineParams) => {
      const target = overrideParams ?? draftParams;
      if (!target) return;
      await executeForecast(target);
      setLastActionNote(null);
    },
    [draftParams, executeForecast]
  );

  const applyEstimatedRate = useCallback(
    (rate: number, meta: { diam: number; rop: number; sourceLabel: string }) => {
      if (!Number.isFinite(rate) || rate <= 0) return;
      setDraftParams((prev) =>
        prev
          ? {
              ...prev,
              rate,
              diam: meta.diam,
              rop: meta.rop,
            }
          : prev
      );
      setForecastError(null);
      setLastActionNote(
        `Applied ${rate.toFixed(2)} m3/h estimated cuttings inflow (${meta.sourceLabel}) to scenario draft. Prior forecast is now stale.`
      );
    },
    []
  );

  const resetSensitivity = useCallback(() => {
    setSensitivity(DEFAULT_SENSITIVITY);
  }, []);

  const setCriterionStatus = useCallback((id: string, status: HsseStatus) => {
    setHsseChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  }, []);

  const resetHsseChecklist = useCallback(() => {
    setHsseChecklist(INITIAL_HSSE_CRITERIA);
  }, []);

  const isStale = useMemo(() => {
    if (!lastRun || !draftParams) return false;
    return paramsDiffer(draftParams, lastRun.input) || forecastError !== null;
  }, [draftParams, lastRun, forecastError]);

  const value: ScenarioContextValue = {
    health,
    presets,
    schema,
    bootError,
    isBooting,
    activePresetId,
    draftParams,
    lastRun,
    isRunning,
    forecastError,
    isStale,
    geologyContext,
    sensitivity,
    hsseChecklist,
    lastActionNote,
    clearActionNote: () => setLastActionNote(null),
    retryBoot: () => void boot(),
    loadPreset,
    updateDraftField,
    updateDraftEnvelope,
    resetToPreset,
    importScenarioJson,
    runForecast,
    applyEstimatedRate,
    setGeologyContext,
    setSensitivity,
    resetSensitivity,
    setCriterionStatus,
    resetHsseChecklist,
  };

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
};

export function useScenario(): ScenarioContextValue {
  const ctx = useContext(ScenarioContext);
  if (!ctx) {
    throw new Error('useScenario must be used within ScenarioProvider');
  }
  return ctx;
}
