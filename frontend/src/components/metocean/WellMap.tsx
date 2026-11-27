import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Globe, Grid } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';

export interface WellLocationRow {
  case: string;
  wellbore: string;
  npdid: number;
  ed50_utm31_e_m: number;
  ed50_utm31_n_m: number;
  wgs84_lon_approx: number;
  wgs84_lat_approx: number;
  total_md_m: number;
  tvd_m: number;
  water_depth_m: number;
  source: string;
}

interface WellMapProps {
  wells: WellLocationRow[];
  activeCase: 'F15' | 'F1C';
}

export const WellMap: React.FC<WellMapProps> = ({ wells, activeCase }) => {
  const [useOsm, setUseOsm] = useState(false);
  const [osmScope, setOsmScope] = useState<'platform' | 'regional'>('platform');
  const [tileError, setTileError] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!useOsm || !mapRef.current || wells.length === 0) return;

    setTileError(false);
    const centerLat = wells.reduce((a, w) => a + w.wgs84_lat_approx, 0) / wells.length;
    const centerLon = wells.reduce((a, w) => a + w.wgs84_lon_approx, 0) / wells.length;

    const map = L.map(mapRef.current, {
      center: [centerLat, centerLon],
      zoom: osmScope === 'regional' ? 7 : 13,
      attributionControl: true,
    });
    leafletRef.current = map;

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });
    tiles.on('tileerror', () => setTileError(true));
    tiles.addTo(map);

    wells.forEach((w) => {
      const isSelected = w.case === activeCase;
      L.circleMarker([w.wgs84_lat_approx, w.wgs84_lon_approx], {
        radius: isSelected ? 9 : 7,
        color: isSelected ? '#086E80' : '#94600B',
        fillColor: isSelected ? '#086E80' : '#94600B',
        fillOpacity: 0.85,
        weight: 2,
      })
        .bindPopup(
          `<strong>${w.wellbore}</strong><br/>NPD ID: ${w.npdid}<br/>ED50 UTM31: ${w.ed50_utm31_e_m.toFixed(2)} E, ${w.ed50_utm31_n_m.toFixed(2)} N<br/>Water depth: ${w.water_depth_m} m`
        )
        .addTo(map);
    });

    return () => {
      map.remove();
      leafletRef.current = null;
    };
  }, [useOsm, osmScope, wells, activeCase]);

  const f15 = wells.find((w) => w.case === 'F15');
  const f1c = wells.find((w) => w.case === 'F1C');
  const separationM =
    f15 && f1c
      ? Math.hypot(f15.ed50_utm31_e_m - f1c.ed50_utm31_e_m, f15.ed50_utm31_n_m - f1c.ed50_utm31_n_m)
      : null;

  return (
    <section className="panel-surface space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
            Spatial wellbore context (Volve field, North Sea)
          </h2>
          <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
            SODIR FactPages slot context only (CRS: ED50 UTM Zone 31N). No vessel routes, ports, or live AIS positions are invented.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="neutral">{useOsm ? 'Optional OSM basemap' : 'Offline graticule default'}</StatusBadge>
          {useOsm && (
            <div role="group" aria-label="Basemap zoom scope" className="inline-flex rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                aria-pressed={osmScope === 'platform'}
                onClick={() => setOsmScope('platform')}
                className={`min-h-[34px] rounded-[6px] px-2.5 py-1 text-xs font-semibold ${
                  osmScope === 'platform' ? 'bg-[var(--brand-soft)] text-[var(--brand)]' : 'text-[var(--ink-secondary)]'
                }`}
              >
                Platform
              </button>
              <button
                type="button"
                aria-pressed={osmScope === 'regional'}
                onClick={() => setOsmScope('regional')}
                className={`min-h-[34px] rounded-[6px] px-2.5 py-1 text-xs font-semibold ${
                  osmScope === 'regional' ? 'bg-[var(--brand-soft)] text-[var(--brand)]' : 'text-[var(--ink-secondary)]'
                }`}
              >
                Regional North Sea
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setUseOsm((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            {useOsm ? <Grid className="h-3.5 w-3.5" aria-hidden="true" /> : <Globe className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{useOsm ? 'Switch to offline graticule' : 'Load OpenStreetMap basemap'}</span>
          </button>
        </div>
      </div>

      {tileError && useOsm && (
        <div role="status" className="rounded-[var(--radius-control)] border border-[var(--warning-line)] bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--warning)]">
          External OpenStreetMap tiles could not be reached offline. Coordinates remain accurate; switch back to the offline graticule if needed.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          {useOsm ? (
            <div
              ref={mapRef}
              aria-label="Leaflet map of Volve F-15 and F-1 C well locations"
              className="h-[260px] w-full rounded-[var(--radius-control)] border border-[var(--line)]"
            />
          ) : (
            <div
              role="img"
              aria-label="Offline ED50 UTM Zone 31N coordinate graticule showing Volve 15/9-F-15 and 15/9-F-1 C separated by ~9.4 m"
              className="rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] p-4"
            >
              <svg viewBox="0 0 420 220" className="h-[220px] w-full">
                {[40, 100, 160].map((y) => (
                  <line key={`h-${y}`} x1="60" y1={y} x2="395" y2={y} stroke="#DAE3EC" strokeDasharray="3 3" />
                ))}
                {[95, 195, 295, 375].map((x) => (
                  <line key={`v-${x}`} x1={x} y1="20" x2={x} y2="185" stroke="#DAE3EC" strokeDasharray="3 3" />
                ))}
                <line x1="60" y1="20" x2="60" y2="185" stroke="#52677B" strokeWidth="1.2" />
                <line x1="60" y1="185" x2="395" y2="185" stroke="#52677B" strokeWidth="1.2" />

                <text x="228" y="208" textAnchor="middle" fill="#3F556C" fontSize="12" fontFamily="Inter Variable, system-ui, sans-serif">
                  ED50 UTM Zone 31N Easting (m): 435,040 to 435,060 E
                </text>
                <text
                  x="14"
                  y="102"
                  textAnchor="middle"
                  fill="#3F556C"
                  fontSize="12"
                  fontFamily="Inter Variable, system-ui, sans-serif"
                  transform="rotate(-90 14 102)"
                >
                  Northing (m)
                </text>
                <text x="54" y="164" textAnchor="end" fill="#52677B" fontSize="11" fontFamily="Inter Variable, system-ui, sans-serif">
                  6478558
                </text>
                <text x="54" y="104" textAnchor="end" fill="#52677B" fontSize="11" fontFamily="Inter Variable, system-ui, sans-serif">
                  6478564
                </text>
                <text x="54" y="44" textAnchor="end" fill="#52677B" fontSize="11" fontFamily="Inter Variable, system-ui, sans-serif">
                  6478570
                </text>

                <line x1="168" y1="72" x2="275" y2="136" stroke="#6F8499" strokeDasharray="4 3" strokeWidth="1.5" />
                <text x="236" y="96" fill="#3F556C" fontSize="12" fontWeight="600" fontFamily="Inter Variable, system-ui, sans-serif">
                  {separationM ? `~${separationM.toFixed(1)} m separation` : '~9.4 m separation'}
                </text>

                <circle
                  cx="168"
                  cy="72"
                  r={activeCase === 'F1C' ? 9 : 7}
                  fill={activeCase === 'F1C' ? '#086E80' : '#FFFFFF'}
                  stroke="#086E80"
                  strokeWidth="2.5"
                />
                <text x="182" y="66" fill="#13263A" fontSize="12" fontWeight="600" fontFamily="Inter Variable, system-ui, sans-serif">
                  15/9-F-1 C (NPD 7405)
                </text>

                <circle
                  cx="275"
                  cy="136"
                  r={activeCase === 'F15' ? 9 : 7}
                  fill={activeCase === 'F15' ? '#94600B' : '#FFFFFF'}
                  stroke="#94600B"
                  strokeWidth="2.5"
                />
                <text x="288" y="140" fill="#13263A" fontSize="12" fontWeight="600" fontFamily="Inter Variable, system-ui, sans-serif">
                  15/9-F-15 (NPD 6184)
                </text>
              </svg>
            </div>
          )}
        </div>

        <div className="overflow-x-auto lg:col-span-6">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Wellbore</th>
                <th className="px-3 py-2 font-semibold">NPD ID</th>
                <th className="px-3 py-2 font-semibold">ED50 UTM31 (E, N)</th>
                <th className="px-3 py-2 font-semibold">WGS84 (Lon, Lat)</th>
                <th className="px-3 py-2 text-right font-semibold">Water depth</th>
              </tr>
            </thead>
            <tbody>
              {wells.map((w) => (
                <tr
                  key={w.case}
                  className={`border-t border-[var(--line)] ${w.case === activeCase ? 'bg-[var(--brand-soft)]/45' : ''}`}
                >
                  <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                    <a
                      href={w.source}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--brand)] underline hover:no-underline"
                    >
                      {w.wellbore}
                    </a>
                  </td>
                  <td className="tabular-nums px-3 py-2.5">{w.npdid}</td>
                  <td className="tabular-nums px-3 py-2.5">
                    {w.ed50_utm31_e_m.toFixed(2)}, {w.ed50_utm31_n_m.toFixed(2)}
                  </td>
                  <td className="tabular-nums px-3 py-2.5">
                    {w.wgs84_lon_approx.toFixed(5)}, {w.wgs84_lat_approx.toFixed(5)}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">{w.water_depth_m} m</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Near-coincident slot coordinates ({separationM ? `${separationM.toFixed(2)} m` : '~9.4 m'} apart on the Volve platform) share ERA5 grid extraction.
          </p>
        </div>
      </div>
    </section>
  );
};
