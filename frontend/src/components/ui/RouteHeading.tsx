import React from 'react';

interface RouteHeadingProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export const RouteHeading: React.FC<RouteHeadingProps> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-4 pb-2">
    <div className="min-w-0">
      <h1 className="text-[28px] font-semibold leading-[1.18] tracking-[-0.02em] text-[var(--ink)]">
        {title}
      </h1>
      <p className="mt-1 text-sm text-[var(--ink-secondary)]">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);
