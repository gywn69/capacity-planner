import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  CloudRain,
  FileSpreadsheet,
  Layers,
  Menu,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useScenario } from '../../context/ScenarioContext';
import { formatUtcTime, formatUtcTimestamp } from '../../lib/format';
import { StatusBadge } from '../ui/StatusBadge';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Work',
    items: [
      { to: '/', label: 'Operations', shortLabel: 'Ops', icon: SlidersHorizontal },
      { to: '/forecast', label: 'AI Forecast Lab', shortLabel: 'AI Lab', icon: Activity },
      { to: '/decisions', label: 'Decisions & HSSE', shortLabel: 'Decide', icon: Scale },
    ],
  },
  {
    label: 'Context',
    items: [
      { to: '/geology', label: 'Geology', shortLabel: 'Geo', icon: Layers },
      { to: '/metocean', label: 'Offshore Metocean', shortLabel: 'Weather', icon: CloudRain },
    ],
  },
  {
    label: 'Research',
    items: [{ to: '/evidence', label: 'Evidence Center', shortLabel: 'Evidence', icon: FileSpreadsheet }],
  },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { health, presets, activePresetId, lastRun, isStale } = useScenario();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [engineDetailsOpen, setEngineDetailsOpen] = useState(false);

  const activePreset = presets.find((p) => p.id === activePresetId);

  const renderNavLinks = (compact = false, onNavigate?: () => void) => (
    <nav aria-label="Workspace navigation" className="flex flex-1 flex-col gap-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!compact && (
            <p className="px-3 pb-1 text-xs font-semibold text-[var(--ink-muted)]">{group.label}</p>
          )}
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {group.items.map((item) => {
              const Icon = item.icon;
              const linkNode = (
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `group relative flex min-h-[40px] items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-1.5 text-[14px] font-medium transition-colors duration-150 ${
                      compact ? 'justify-center px-2 min-h-[44px]' : ''
                    } ${
                      isActive
                        ? 'bg-[var(--brand-soft)] font-semibold text-[var(--brand)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[var(--brand)]"
                        />
                      )}
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden={true} />
                      {!compact && <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );

              if (compact) {
                return (
                  <li key={item.to}>
                    <Tooltip.Root delayDuration={200}>
                      <Tooltip.Trigger asChild>{linkNode}</Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Content
                          side="right"
                          sideOffset={8}
                          className="z-50 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-[var(--shadow-overlay)]"
                        >
                          {item.label}
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  </li>
                );
              }
              return <li key={item.to}>{linkNode}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const engineDetailsBlock = (
    <div className="mt-3 border-t border-[var(--line)] pt-2.5">
      <button
        type="button"
        aria-expanded={engineDetailsOpen}
        onClick={() => setEngineDetailsOpen((v) => !v)}
        className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[var(--radius-control)] px-2.5 py-1.5 text-left text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
      >
        <span>Engine details</span>
        {engineDetailsOpen ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
      {engineDetailsOpen && (
        <div className="mt-2 space-y-1.5 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] p-2.5 text-xs text-[var(--ink-secondary)]">
          <div className="flex justify-between gap-2">
            <span className="text-[var(--ink-muted)]">Engine</span>
            <span className="font-mono-id font-medium text-[var(--ink)]">
              {health?.engine_version ?? 'phase6-locked'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--ink-muted)]">Horizon</span>
            <span className="tabular-nums font-medium text-[var(--ink)]">
              {health?.horizon_h ?? 24} h ({health?.step_min ?? 15} min)
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--ink-muted)]">Checksums</span>
            <span className="font-semibold text-[var(--success)]">
              {health?.manifest_verified ? 'SHA-256 Verified' : 'Unverified'}
            </span>
          </div>
          {health?.model_sha256 && (
            <div className="pt-1">
              <div className="text-[var(--ink-muted)]">models.joblib SHA-256</div>
              <div className="font-mono-id break-all text-xs text-[var(--ink)]">
                {health.model_sha256}
              </div>
            </div>
          )}
          {lastRun?.run_id && (
            <div className="pt-1">
              <div className="text-[var(--ink-muted)]">Last run ID</div>
              <div className="font-mono-id break-all text-xs text-[var(--ink)]">{lastRun.run_id}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <Tooltip.Provider>
      <div className="min-h-screen flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Glass surface 1 of max 2 (R-10): Top sticky utility bar */}
        <header className="glass-surface sticky top-0 z-30 border-b">
          <div className="mx-auto flex min-h-[48px] max-w-[1560px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-6 lg:px-7">
            <div className="flex items-center gap-2.5">
              {/* Mobile/tablet drawer trigger (<1024px) */}
              <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <Dialog.Trigger asChild>
                  <button
                    type="button"
                    aria-label="Open navigation menu"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] lg:hidden"
                  >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </button>
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(19,38,58,0.38)]" />
                  <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow-overlay)]"
                  >
                    <div className="flex items-center justify-between pb-4">
                      <div>
                        <Dialog.Title className="text-base font-bold text-[var(--ink)]">
                          Capacity Planner
                        </Dialog.Title>
                        <p className="text-xs text-[var(--ink-muted)]">Daylight Precision · Phase 6</p>
                      </div>
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Close navigation menu"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                        >
                          <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </Dialog.Close>
                    </div>
                    {renderNavLinks(false, () => setMobileMenuOpen(false))}
                    {engineDetailsBlock}
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>

              <div className="flex items-baseline gap-2.5">
                <span className="text-base font-bold tracking-[-0.015em] text-[var(--ink)]">
                  Capacity Planner
                </span>
                <span className="hidden text-xs font-medium text-[var(--ink-muted)] sm:inline">
                  North Sea Daylight · Phase 6 Locked
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <StatusBadge tone="warning" icon="warning">
                Synthetic sandbox
              </StatusBadge>
              <StatusBadge tone="danger" icon="alert">
                Actual decision: HOLD
              </StatusBadge>
              {activePreset && (
                <span
                  title={activePreset.label}
                  className="hidden max-w-[240px] truncate rounded-[var(--radius-badge)] border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)] md:inline-block"
                >
                  {activePreset.label}
                </span>
              )}
              <span
                title={`Last evaluated: ${formatUtcTimestamp(lastRun?.evaluated_at_utc)}${isStale ? ' (Stale)' : ''}`}
                aria-label={`Last evaluated ${formatUtcTimestamp(lastRun?.evaluated_at_utc)}${isStale ? ', stale' : ''}`}
                className="hidden text-xs text-[var(--ink-muted)] xl:inline tabular-nums"
              >
                Run {formatUtcTime(lastRun?.evaluated_at_utc)}
                {isStale ? ' · Stale' : ''}
              </span>
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[1560px] flex-1 gap-4 px-3 py-2.5 sm:gap-5 sm:px-6 sm:py-3 lg:px-7">
          {/* Solid opaque compact rail (1024px - 1279px) */}
          <aside
            aria-label="Primary compact navigation"
            className="panel-surface hidden w-[64px] shrink-0 flex-col p-2 lg:flex xl:hidden sticky top-[62px] self-start max-h-[calc(100vh-76px)] overflow-y-auto"
          >
            {renderNavLinks(true)}
          </aside>

          {/* Solid opaque full left rail (>=1280px) */}
          <aside
            aria-label="Primary navigation"
            className="panel-surface hidden w-[212px] shrink-0 flex-col p-3 xl:flex sticky top-[62px] self-start max-h-[calc(100vh-76px)] overflow-y-auto"
          >
            {renderNavLinks(false)}
            {engineDetailsBlock}
          </aside>

          <main id="main-content" className="min-w-0 flex-1 pb-8">
            {children}
          </main>
        </div>
      </div>
    </Tooltip.Provider>
  );
};
