import React from 'react';

interface RouteHeadingProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export const RouteHeading: React.FC<RouteHeadingProps> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-center justify-between gap-2.5">
    <div className="min-w-0">
      <h1 className="text-[28px] sm:text-[30px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)]">
        {title}
      </h1>
      <p className="mt-0.5 text-[14px] leading-[1.4] text-[var(--ink-secondary)]">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);
