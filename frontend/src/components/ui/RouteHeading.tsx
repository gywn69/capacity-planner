import React from 'react';

interface RouteHeadingProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export const RouteHeading: React.FC<RouteHeadingProps> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 pb-0.5">
    <div className="min-w-0">
      <h1 className="text-[24px] sm:text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]">
        {title}
      </h1>
      <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);
