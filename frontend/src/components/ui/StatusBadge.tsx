import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export type BadgeTone = 'neutral' | 'brand' | 'warning' | 'danger' | 'success' | 'ml';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--line)]',
  brand: 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand-line)]',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning-line)]',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger-line)]',
  success: 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success-line)]',
  ml: 'bg-[var(--pure-ml-soft)] text-[var(--pure-ml)] border-[var(--pure-ml-line)]',
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  icon?: 'alert' | 'warning' | 'check' | 'info' | 'none';
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'neutral',
  icon = 'none',
  children,
  className = '',
}) => {
  const IconComp =
    icon === 'alert'
      ? ShieldAlert
      : icon === 'warning'
        ? AlertTriangle
        : icon === 'check'
          ? CheckCircle2
          : icon === 'info'
            ? Info
            : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] border px-2.5 py-0.5 text-xs font-semibold leading-[1.3] ${TONE_CLASSES[tone]} ${className}`}
    >
      {IconComp && <IconComp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};
