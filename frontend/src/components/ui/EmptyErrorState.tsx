import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface EmptyErrorStateProps {
  variant: 'loading' | 'empty' | 'error';
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export const EmptyErrorState: React.FC<EmptyErrorStateProps> = ({
  variant,
  title,
  description,
  onRetry,
  retryLabel = 'Retry request',
}) => {
  if (variant === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="panel-surface flex items-center gap-3 px-5 py-6 text-sm text-[var(--ink-secondary)]"
      >
        <RefreshCw className="h-4 w-4 animate-spin text-[var(--brand)]" aria-hidden="true" />
        <div>
          <p className="font-semibold text-[var(--ink)]">{title}</p>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{description}</p>
        </div>
      </div>
    );
  }

  const isError = variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`rounded-[var(--radius-panel)] border px-5 py-5 ${
        isError
          ? 'border-[#E7B6BC] bg-[var(--danger-soft)] text-[var(--danger)]'
          : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="mt-1 text-sm opacity-90">{description}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};
