import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, Play, SlidersHorizontal, X } from 'lucide-react';
import { useScenario, validateDraftParams } from '../../context/ScenarioContext';
import type { EngineKey, SchemaField } from '../../types/api';
import { Disclosure } from '../ui/Disclosure';

const GROUP_ORDER: Array<SchemaField['group']> = ['Inventory', 'Vessel', 'Metocean', 'Geology & rate'];

interface NumericFieldProps {
  field: SchemaField;
  value: number;
  isOutsideTraining: boolean;
  hasCustomError?: string | null;
  onChange: (key: EngineKey, value: number) => void;
}

const PrecisionField: React.FC<NumericFieldProps> = ({
  field,
  value,
  isOutsideTraining,
  hasCustomError,
  onChange,
}) => {
  const [focused, setFocused] = useState(false);
  const [buffer, setBuffer] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [showRangeHint, setShowRangeHint] = useState(false);

  const decimals = field.key === 'wind_slope' || field.key === 'wave_slope' ? 3 : 2;
  const displayValue = focused ? buffer : Number.isFinite(value) ? value.toFixed(decimals) : '';

  const handleFocus = () => {
    setFocused(true);
    setBuffer(String(value));
    setParseError(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setBuffer(next);
    if (next.trim() === '' || next.trim() === '-' || next.endsWith('.')) {
      setParseError('Enter a finite number.');
      return;
    }
    const parsed = Number(next);
    if (!Number.isFinite(parsed)) {
      setParseError('Value must be finite.');
      return;
    }
    setParseError(null);
    if (Math.abs(parsed - value) > 1e-12) {
      onChange(field.key, parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    setParseError(null);
  };

  const errorText = hasCustomError || parseError;
  const inputId = `scenario-field-${field.key}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-[13.5px] font-medium text-[var(--ink)]">
          {field.label}{' '}
          <span className="font-normal text-[var(--ink-muted)]">({field.unit})</span>
        </label>
        <button
          type="button"
          onClick={() => setShowRangeHint((v) => !v)}
          aria-expanded={showRangeHint}
          className="font-mono-id rounded px-1.5 py-0.5 text-xs text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          title={`Exact draft: ${value}`}
        >
          {field.key}
        </button>
      </div>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-invalid={Boolean(errorText)}
        aria-describedby={errorText ? `${inputId}-err` : undefined}
        className={`tabular-nums min-h-[40px] w-full rounded-[var(--radius-control)] border bg-[var(--surface)] px-3 py-1.5 text-[14px] text-[var(--ink)] transition-colors ${
          errorText
            ? 'border-[var(--danger)] bg-[var(--danger-soft)]'
            : isOutsideTraining
              ? 'border-[var(--warning)]'
              : 'border-[var(--control-line)] focus:border-[var(--brand)]'
        }`}
      />
      {errorText && (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--danger)]">
          {errorText}
        </p>
      )}
      {(showRangeHint || isOutsideTraining) && (
        <p
          className={`text-xs ${
            isOutsideTraining ? 'font-medium text-[var(--warning)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          {isOutsideTraining ? 'Outside F15 training range: ' : 'F15 training range: '}
          <span className="tabular-nums">
            [{field.training_min.toFixed(2)}, {field.training_max.toFixed(2)}]
          </span>{' '}
          ({field.constraint})
        </p>
      )}
    </div>
  );
};

interface ScenarioEditorBodyProps {
  onRunAndClose?: () => void;
  hideRunButton?: boolean;
  runButtonLabel?: string;
}

export const ScenarioEditorBody: React.FC<ScenarioEditorBodyProps> = ({
  onRunAndClose,
  hideRunButton = false,
  runButtonLabel = 'Run forecast',
}) => {
  const {
    schema,
    draftParams,
    lastRun,
    isRunning,
    updateDraftField,
    updateDraftEnvelope,
    runForecast,
  } = useScenario();

  if (!schema || !draftParams) {
    return (
      <div className="p-4 text-[14px] text-[var(--ink-muted)]">
        Loading 20-key scenario schema...
      </div>
    );
  }

  const outsideSet = new Set(lastRun?.result.outside_training_marginal_range ?? []);
  const validationError = validateDraftParams(draftParams);
  const fillConflict = draftParams.fill >= draftParams.cap;

  const basicFields = schema.fields.filter(
    (f) => f.tier === 'basic' && f.key !== 'wind_limit' && f.key !== 'wave_limit'
  );
  const advancedFields = schema.fields.filter((f) => f.tier === 'advanced');
  const advancedViolations = advancedFields.filter((f) => outsideSet.has(f.key)).length;

  const currentEnvelopeKey =
    Math.abs(draftParams.wind_limit - 15) < 1e-6 && Math.abs(draftParams.wave_limit - 4) < 1e-6
      ? '15_4'
      : '12_3';

  return (
    <div className="space-y-4">
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[var(--danger-line)] bg-[var(--danger-soft)] p-3 text-xs font-medium text-[var(--danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {GROUP_ORDER.filter((g) => g !== 'Geology & rate').map((group) => {
        const fields = basicFields.filter((f) => f.group === group);
        if (fields.length === 0 && group !== 'Metocean') return null;
        return (
          <fieldset key={group} className="m-0 space-y-2.5 border-0 p-0">
            <legend className="text-xs font-semibold text-[var(--ink-secondary)]">
              {group}
            </legend>
            {fields.map((field) => (
              <PrecisionField
                key={field.key}
                field={field}
                value={draftParams[field.key]}
                isOutsideTraining={
                  draftParams[field.key] < field.training_min - 1e-8 ||
                  draftParams[field.key] > field.training_max + 1e-8
                }
                hasCustomError={
                  field.key === 'fill' && fillConflict
                    ? 'Fill must be strictly less than capacity (fill < cap).'
                    : null
                }
                onChange={updateDraftField}
              />
            ))}
            {group === 'Metocean' && (
              <div className="space-y-1">
                <label
                  htmlFor="scenario-envelope-select"
                  className="text-[13.5px] font-medium text-[var(--ink)]"
                >
                  Hypothetical weather envelope
                </label>
                <select
                  id="scenario-envelope-select"
                  value={currentEnvelopeKey}
                  onChange={(e) => {
                    if (e.target.value === '15_4') {
                      updateDraftEnvelope(15, 4);
                    } else {
                      updateDraftEnvelope(12, 3);
                    }
                  }}
                  className="min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-[14px] text-[var(--ink)]"
                >
                  <option value="12_3">12 m/s wind, 3 m Hs (hypothetical)</option>
                  <option value="15_4">15 m/s wind, 4 m Hs (hypothetical)</option>
                </select>
                <p className="text-xs text-[var(--ink-muted)]">
                  Paired engine limits only; not a certified vessel DP limit.
                </p>
              </div>
            )}
          </fieldset>
        );
      })}

      <Disclosure
        title="Advanced inputs"
        summary={`${advancedFields.length} keys${advancedViolations > 0 ? ` · ${advancedViolations} outside support` : ''}`}
      >
        <div className="space-y-3 pt-1">
          <p className="text-xs text-[var(--ink-muted)]">
            Physics uses inflow rate directly; geological fields inform the ML models and optional Geology calculator.
          </p>
          {advancedFields.map((field) => (
            <PrecisionField
              key={field.key}
              field={field}
              value={draftParams[field.key]}
              isOutsideTraining={
                draftParams[field.key] < field.training_min - 1e-8 ||
                draftParams[field.key] > field.training_max + 1e-8
              }
              onChange={updateDraftField}
            />
          ))}
        </div>
      </Disclosure>

      {!hideRunButton && (
        <div className="pt-1">
          <button
            type="button"
            disabled={isRunning || Boolean(validationError)}
            onClick={() => {
              void runForecast().then(() => {
                onRunAndClose?.();
              });
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-55"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{isRunning ? 'Running Phase 6 engine...' : runButtonLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const ScenarioEditorSheet: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerClassName?: string;
}> = ({ open, onOpenChange, triggerClassName = '' }) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Trigger asChild>
      <button
        type="button"
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)] ${triggerClassName}`}
      >
        <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Edit scenario</span>
      </button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(19,38,58,0.38)]" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[430px] flex-col overflow-y-auto border-l border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-overlay)]"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--line)] pb-3">
          <div>
            <Dialog.Title className="text-[17px] font-semibold text-[var(--ink)]">
              Edit scenario inputs (20 keys)
            </Dialog.Title>
            <p className="text-xs text-[var(--ink-muted)]">
              Draft changes retain exact precision and mark prior run stale until executed.
            </p>
          </div>
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close scenario editor"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </Dialog.Close>
        </div>
        <ScenarioEditorBody
          onRunAndClose={() => onOpenChange(false)}
          runButtonLabel="Apply & run forecast"
        />
        <div className="mt-3">
          <Dialog.Close asChild>
            <button
              type="button"
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-2 text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Keep draft &amp; close
            </button>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);
