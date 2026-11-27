import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export type BadgeTone = 'neutral' | 'brand' | 'warning' | 'danger' | 'success' | 'ml';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--line)]',
  brand: 'bg-[var(--brand-soft)] text-[var(--brand)] border-[#B7DDE3]',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[#E9C98E]',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[#E7B6BC]',
  success: 'bg-[var(--success-soft)] text-[var(--success)] border-[#B4DEC6]',
  ml: 'bg-[#EFEAF8] text-[var(--pure-ml)] border-[#D1C4EE]',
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
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] border px-2.5 py-1 text-xs font-semibold leading-tight ${TONE_CLASSES[tone]} ${className}`}
    >
      {IconComp && <IconComp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};
