import React, { useId, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface DisclosureProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const Disclosure: React.FC<DisclosureProps> = ({
  title,
  summary,
  defaultOpen = false,
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={`rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-4 py-2 text-left text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
      >
        <span className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          )}
          <span>{title}</span>
        </span>
        {summary && <span className="text-xs font-normal text-[var(--ink-muted)]">{summary}</span>}
      </button>
      {open && (
        <div id={panelId} className="border-t border-[var(--line)] px-4 py-3 text-[14px] text-[var(--ink-secondary)]">
          {children}
        </div>
      )}
    </div>
  );
};
