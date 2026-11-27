/* Shared Operations prototype controller for Capacity Planner V2.3 isolated variants.
 * Renders real frozen Phase 6 outputs from ../data/scenarios.json without altering engine contracts.
 */
(function () {
  'use strict';

  const OPTION_LABELS = {
    baseline: 'Baseline schedule',
    advance_2h: 'Advance vessel ETA by 2 h (scenario)',
    reserve_2m3: 'Reserve +2 m3 capacity',
    combined: 'Combined (ETA -2 h + 2 m3)',
  };

  const OPTION_SHORT_LABELS = {
    baseline: 'Baseline',
    advance_2h: 'ETA -2 h',
    reserve_2m3: 'Reserve +2 m3',
    combined: 'Combined',
  };

  const OPTION_DESCRIPTIONS = {
    baseline: 'Scheduled vessel ETA with nominal synthetic capacity.',
    advance_2h:
      'Scenario: vessel ETA 2 h earlier. Discharge still needs 1.5 h setup inside weather limits, so an earlier transfer is not guaranteed.',
    reserve_2m3: 'Adds 2 m3 synthetic buffer capacity to the nominal cap.',
    combined: 'Vessel ETA 2 h earlier plus 2 m3 synthetic buffer capacity.',
  };

  const LANE_ORDER = ['combined', 'reserve_2m3', 'advance_2h', 'baseline'];
  const DISPLAY_ORDER = ['baseline', 'advance_2h', 'reserve_2m3', 'combined'];
  const RESIDUAL_RANGE_NOTE =
    '90th-percentile synthetic validation residual range; not a confidence interval';

  const ENGINE_KEYS = [
    'diam', 'rop', 'age', 'load', 'wash', 'bulk', 'route', 'cap', 'fill',
    'rate', 'rate_prev', 'eta', 'transfer_rate', 'booked', 'wind', 'wave',
    'wind_slope', 'wave_slope', 'wind_limit', 'wave_limit',
  ];

  function isCapped24h(v) {
    return Number.isFinite(v) && v >= 23.999;
  }

  function formatHorizonHours(v) {
    if (!Number.isFinite(v)) return 'Unknown';
    return isCapped24h(v) ? '24.00 h (capped)' : `${v.toFixed(2)} h`;
  }

  function formatSignedDelta(value, decimals, unit) {
    if (!Number.isFinite(value)) return 'Unknown';
    if (Math.abs(value) < 1e-9 || Number(Math.abs(value).toFixed(decimals)) === 0) {
      return unit ? `${(0).toFixed(decimals)} ${unit}` : (0).toFixed(decimals);
    }
    const sign = value > 0 ? '+' : '-';
    const formatted = Math.abs(value).toFixed(decimals);
    return unit ? `${sign}${formatted} ${unit}` : `${sign}${formatted}`;
  }

  function optionDelta(val, baseVal, isBaseline) {
    return isBaseline ? 0 : val - baseVal;
  }

  function describePointGap(fullH, releaseH) {
    if (!Number.isFinite(fullH) || !Number.isFinite(releaseH) || releaseH - fullH <= 1e-6) {
      return null;
    }
    const hours = releaseH - fullH;
    const lowerBound = isCapped24h(releaseH);
    return {
      hours,
      lowerBound,
      text: `${lowerBound ? '>= ' : ''}${hours.toFixed(2)} h`,
    };
  }

  function formatAlertState(active) {
    return active ? '4 h alert active' : 'No 4 h alert';
  }

  function paramsEqual(a, b) {
    if (!a || !b) return false;
    return ENGINE_KEYS.every((k) => Number.isFinite(a[k]) && Number.isFinite(b[k]) && Math.abs(a[k] - b[k]) < 1e-12);
  }

  function validateDraftParams(params) {
    for (const k of ENGINE_KEYS) {
      if (typeof params[k] !== 'number' || !Number.isFinite(params[k])) {
        return `${k} must be a finite numeric value.`;
      }
    }
    const pos = ['diam', 'rop', 'wash', 'bulk', 'cap', 'rate', 'rate_prev', 'transfer_rate', 'booked', 'wind_limit', 'wave_limit'];
    for (const k of pos) {
      if (params[k] <= 0) return `${k} must be greater than 0.`;
    }
    const nonneg = ['age', 'fill', 'eta', 'wind', 'wave'];
    for (const k of nonneg) {
      if (params[k] < 0) return `${k} must be 0 or greater.`;
    }
    if (params.fill >= params.cap) {
      return 'Fill must be strictly less than capacity (fill < cap).';
    }
    if (!(params.load > 0 && params.load <= 1)) return 'load must be within (0, 1].';
    if (!(params.route >= 0 && params.route <= 1)) return 'route must be within [0, 1].';
    const pairA = Math.abs(params.wind_limit - 12) < 1e-9 && Math.abs(params.wave_limit - 3) < 1e-9;
    const pairB = Math.abs(params.wind_limit - 15) < 1e-9 && Math.abs(params.wave_limit - 4) < 1e-9;
    if (!pairA && !pairB) {
      return 'Only paired hypothetical envelopes (12 m/s, 3 m Hs) or (15 m/s, 4 m Hs) are supported.';
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildTimelineOption(result, showResidualBands, theme) {
    const byId = new Map();
    for (const opt of result.options) byId.set(opt.option, opt);
    const lanes = LANE_ORDER.map((id) => byId.get(id)).filter(Boolean);
    const laneNames = lanes.map((o) => OPTION_SHORT_LABELS[o.option]);

    const fullBandData = lanes.map((o, idx) => [idx, o.full_validation_error_band_h[0], o.full_validation_error_band_h[1], o.option]);
    const releaseBandData = lanes.map((o, idx) => [idx, o.release_validation_error_band_h[0], o.release_validation_error_band_h[1], o.option]);

    const baselineRow = byId.get('baseline');
    const baselineIdx = lanes.findIndex((o) => o.option === 'baseline');
    const baselineGap = baselineRow ? describePointGap(baselineRow.physics_full_h, baselineRow.physics_release_h) : null;

    const fullPoints = lanes.map((o, idx) => {
      const closeToRelease = Math.abs(o.physics_release_h - o.physics_full_h) < 3.4;
      const nearRightEdge = o.physics_full_h > 19.5;
      return {
        value: [o.physics_full_h, idx],
        option: o.option,
        band: o.full_validation_error_band_h,
        symbolOffset: [0, showResidualBands ? -7 : 0],
        label: {
          show: true,
          position: nearRightEdge ? 'left' : closeToRelease ? 'top' : 'right',
          distance: 6,
          formatter: () => formatHorizonHours(o.physics_full_h),
          color: theme.physicsColor,
          fontWeight: 600,
          fontSize: 11,
          fontFamily: theme.fontFamily,
        },
      };
    });

    const releasePoints = lanes.map((o, idx) => {
      const nearRightEdge = o.physics_release_h > 18.5;
      const closeToFull = Math.abs(o.physics_release_h - o.physics_full_h) < 3.4;
      return {
        value: [o.physics_release_h, idx],
        option: o.option,
        band: o.release_validation_error_band_h,
        symbolOffset: [0, showResidualBands ? 7 : 0],
        label: {
          show: true,
          position: nearRightEdge ? 'left' : closeToFull ? 'bottom' : 'right',
          distance: 6,
          formatter: () => formatHorizonHours(o.physics_release_h),
          color: theme.dischargeColor,
          fontWeight: 600,
          fontSize: 11,
          fontFamily: theme.fontFamily,
        },
      };
    });

    const makeBandSeries = (name, data, offsetPx, fillColor, strokeColor) => ({
      name,
      type: 'custom',
      silent: false,
      z: 2,
      renderItem: (_params, api) => {
        const laneIdx = api.value(0);
        const start = api.coord([api.value(1), laneIdx]);
        const end = api.coord([api.value(2), laneIdx]);
        const h = 8;
        return {
          type: 'rect',
          shape: {
            x: start[0],
            y: start[1] + offsetPx - h / 2,
            width: Math.max(2, end[0] - start[0]),
            height: h,
            r: theme.bandRadius ?? 4,
          },
          style: { fill: fillColor, stroke: strokeColor, lineWidth: 1 },
        };
      },
      data,
    });

    const series = [];

    if (theme.showAlertZoneBand) {
      series.push({
        name: '4 h evaluation window',
        type: 'custom',
        silent: true,
        z: 1,
        renderItem: (_p, api) => {
          const p0 = api.coord([0, 0]);
          const p4 = api.coord([4, 0]);
          return {
            type: 'rect',
            shape: { x: p0[0], y: 26, width: Math.max(2, p4[0] - p0[0]), height: api.getHeight() - 62 },
            style: { fill: 'rgba(161, 42, 53, 0.045)' },
          };
        },
        data: [[0]],
      });
    }

    if (baselineGap && baselineRow && baselineIdx >= 0) {
      series.push({
        name: 'Baseline point gap',
        type: 'custom',
        silent: true,
        z: 3,
        renderItem: (_params, api) => {
          const p1 = api.coord([api.value(1), api.value(0)]);
          const p2 = api.coord([api.value(2), api.value(0)]);
          const spanPx = p2[0] - p1[0];
          const thresholdX = api.coord([4, api.value(0)])[0];
          const capX = api.coord([24, api.value(0)])[0];
          const midX = (p1[0] + p2[0]) / 2;
          const labelX = Math.abs(midX - thresholdX) < 58 && p2[0] - thresholdX > 64 ? (thresholdX + p2[0]) / 2 : midX;
          const showGapText = spanPx >= 135 && capX - labelX > 72;
          return {
            type: 'group',
            children: [
              {
                type: 'line',
                shape: { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] },
                style: { stroke: theme.inkMuted, lineWidth: 1.25, lineDash: [3, 3] },
              },
              ...(showGapText
                ? [
                    {
                      type: 'text',
                      style: {
                        x: labelX,
                        y: p1[1] - 13,
                        text: `Gap ${baselineGap.text} (point est.)`,
                        textAlign: 'center',
                        fill: theme.inkSecondary,
                        font: `600 10px ${theme.fontFamily}`,
                      },
                    },
                  ]
                : []),
            ],
          };
        },
        data: [[baselineIdx, baselineRow.physics_full_h, baselineRow.physics_release_h]],
      });
    }

    if (showResidualBands) {
      series.push(
        makeBandSeries('Full residual range', fullBandData, -7, theme.fullBandFill, theme.fullBandStroke),
        makeBandSeries('Discharge residual range', releaseBandData, 7, theme.releaseBandFill, theme.releaseBandStroke)
      );
    }

    series.push(
      {
        name: 'Time to full (no transfer)',
        type: 'scatter',
        symbol: 'circle',
        symbolSize: 10,
        z: 5,
        itemStyle: { color: theme.physicsColor, borderColor: '#FFFFFF', borderWidth: 1.5 },
        data: fullPoints,
        markLine: {
          symbol: ['none', 'none'],
          silent: true,
          data: [
            {
              xAxis: 4,
              lineStyle: { color: theme.dangerColor, type: 'dashed', width: 1.5 },
              label: {
                show: true,
                position: 'end',
                rotate: 0,
                distance: 4,
                formatter: '4 h threshold',
                color: theme.dangerColor,
                fontWeight: 600,
                fontSize: 11,
                fontFamily: theme.fontFamily,
              },
            },
            {
              xAxis: 24,
              lineStyle: { color: theme.inkMuted, type: 'dotted', width: 1.5 },
              label: {
                show: true,
                position: 'end',
                rotate: 0,
                distance: 4,
                align: 'right',
                formatter: '24 h cap',
                color: theme.inkSecondary,
                fontWeight: 600,
                fontSize: 11,
                fontFamily: theme.fontFamily,
              },
            },
          ],
        },
      },
      {
        name: 'First simulated discharge',
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: 11,
        z: 6,
        itemStyle: { color: theme.dischargeColor, borderColor: '#FFFFFF', borderWidth: 1.5 },
        data: releasePoints,
      }
    );

    return {
      animation: false,
      textStyle: { fontFamily: theme.fontFamily, color: theme.ink, fontSize: 12 },
      grid: { left: 96, right: 24, top: 28, bottom: 38, containLabel: false },
      tooltip: {
        backgroundColor: '#FFFFFF',
        borderColor: theme.lineStrong,
        borderWidth: 1,
        textStyle: { color: theme.ink, fontFamily: theme.fontFamily, fontSize: 12 },
        trigger: 'item',
        formatter: (raw) => {
          if (!raw.data) return '';
          if (Array.isArray(raw.data)) {
            const lo = Number(raw.data[1]).toFixed(2);
            const hi = Number(raw.data[2]).toFixed(2);
            const optId = raw.data[3];
            if (typeof optId !== 'string') return '';
            return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: ${lo} h to ${hi} h<br/><span style="color:${theme.inkMuted}">${RESIDUAL_RANGE_NOTE}</span>`;
          }
          const val = raw.data.value?.[0] ?? 0;
          const optId = raw.data.option;
          const band = raw.data.band;
          return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: <b>${formatHorizonHours(val)}</b>${
            band ? `<br/>${RESIDUAL_RANGE_NOTE}: [${band[0].toFixed(2)}, ${band[1].toFixed(2)}] h` : ''
          }`;
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 24,
        interval: 4,
        name: 'Hours from t0 (0 to 24 h capped horizon)',
        nameLocation: 'middle',
        nameGap: 24,
        axisLine: { lineStyle: { color: theme.inkMuted, width: 1 } },
        axisTick: { lineStyle: { color: theme.inkMuted } },
        splitLine: { lineStyle: { color: theme.gridLine, type: 'dashed' } },
        axisLabel: { color: theme.inkSecondary, formatter: '{value} h', fontSize: 12 },
        nameTextStyle: { color: theme.inkSecondary, fontSize: 12, fontWeight: 500 },
      },
      yAxis: {
        type: 'category',
        data: laneNames,
        axisLine: { lineStyle: { color: theme.inkMuted, width: 1 } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { color: theme.ink, fontWeight: 600, fontSize: 12 },
      },
      series,
    };
  }

  window.CapacityOpsPrototype = {
    async mount(config) {
      const resp = await fetch('../data/scenarios.json');
      const data = await resp.json();

      const state = {
        data,
        activePresetId: 'in_support_f15',
        selectedPresetId: 'in_support_f15',
        draftParams: { ...data.presets[0].params },
        lastRun: {
          presetId: data.presets[0].id,
          input: { ...data.presets[0].params },
          result: data.presets[0].result,
          evaluatedAt: '2026-11-27 14:40:00 UTC',
        },
        showResidualBands: true,
        showDataTable: false,
        expandedOptions: {},
        actionNote: null,
        forecastError: null,
        showAdvancedFields: false,
      };

      const el = (id) => document.getElementById(id);
      let chart = null;

      function getIsStale() {
        return !paramsEqual(state.draftParams, state.lastRun.input) || state.forecastError !== null;
      }

      function syncChart() {
        const container = el('timeline-canvas');
        const fallback = el('timeline-fallback');
        if (!container || !fallback) return;
        if (state.showDataTable) {
          container.hidden = true;
          fallback.hidden = false;
          renderFallbackTable();
          return;
        }
        container.hidden = false;
        fallback.hidden = true;
        if (!chart && window.echarts) {
          chart = window.echarts.init(container, undefined, { renderer: 'canvas' });
        }
        if (chart) {
          chart.setOption(buildTimelineOption(state.lastRun.result, state.showResidualBands, config.chartTheme), true);
          chart.resize();
        }
      }

      function renderFallbackTable() {
        const tbody = el('timeline-fallback-tbody');
        if (!tbody) return;
        const byId = new Map(state.lastRun.result.options.map((o) => [o.option, o]));
        tbody.innerHTML = DISPLAY_ORDER.map((id) => {
          const r = byId.get(id);
          return `<tr>
            <td><strong>${escapeHtml(OPTION_LABELS[id])}</strong></td>
            <td class="num">${formatHorizonHours(r.physics_full_h)}</td>
            <td class="num">[${r.full_validation_error_band_h[0].toFixed(2)}, ${r.full_validation_error_band_h[1].toFixed(2)}] h</td>
            <td class="num">${formatHorizonHours(r.physics_release_h)}</td>
            <td class="num">[${r.release_validation_error_band_h[0].toFixed(2)}, ${r.release_validation_error_band_h[1].toFixed(2)}] h</td>
          </tr>`;
        }).join('');
      }

      function renderComparisonTables() {
        const res = state.lastRun.result;
        const byId = new Map(res.options.map((o) => [o.option, o]));
        const base = byId.get('baseline');

        const buildDesktopRows = () => DISPLAY_ORDER.map((optId) => {
          const row = byId.get(optId);
          const isPick = res.guarded_sandbox_option === optId;
          const isBase = optId === 'baseline';
          const dCost = optionDelta(row.physics_cost_proxy_million, base.physics_cost_proxy_million, isBase);
          const dCo2 = optionDelta(row.physics_co2_proxy_kg, base.physics_co2_proxy_kg, isBase);
          const costCls = dCost < -1e-6 ? 'delta-neg' : dCost > 1e-6 ? 'delta-pos' : 'delta-zero';
          const co2Cls = dCo2 < -1e-6 ? 'delta-neg' : dCo2 > 1e-6 ? 'delta-pos' : 'delta-zero';
          const expanded = Boolean(state.expandedOptions[optId]);

          return `
            <tr class="${isPick ? 'row-guarded' : ''}">
              <td class="col-opt">
                <span class="opt-name">${escapeHtml(OPTION_LABELS[optId])}</span>
                ${isPick ? '<span class="badge badge-brand">Guarded pick</span>' : ''}
              </td>
              <td class="num">${formatHorizonHours(row.physics_full_h)}</td>
              <td class="num">${formatHorizonHours(row.physics_release_h)}</td>
              <td class="num">${row.physics_blocked_h.toFixed(2)} h</td>
              <td class="num">${row.physics_cost_proxy_million.toFixed(2)} M</td>
              <td class="num ${costCls}">${formatSignedDelta(dCost, 2, 'M')}</td>
              <td class="num">${row.physics_co2_proxy_kg.toFixed(1)} kg</td>
              <td class="num ${co2Cls}">${formatSignedDelta(dCo2, 1, 'kg')}</td>
              <td><span class="badge badge-danger">${escapeHtml(row.actual_decision)}</span></td>
              <td class="num">
                <button type="button" class="row-expand-btn" data-expand-opt="${optId}" aria-expanded="${expanded}" aria-label="Toggle details for ${escapeHtml(OPTION_LABELS[optId])}">
                  ${expanded ? 'Hide' : 'Details'}
                </button>
              </td>
            </tr>
            ${expanded ? `
              <tr class="row-detail">
                <td colspan="10">
                  <p class="detail-desc">${escapeHtml(OPTION_DESCRIPTIONS[optId])}</p>
                  <div class="detail-grid">
                    <div><strong>Response proxy:</strong> Cost ${row.response_cost_proxy_million.toFixed(2)} M IDR · Fuel ${row.response_fuel_proxy_L.toFixed(1)} L</div>
                    <div><strong>Pure ML (research):</strong> Full ${formatHorizonHours(row.pure_ml_full_h)} · Blocked ${row.pure_ml_blocked_h.toFixed(2)} h · Cost ${row.pure_ml_cost_proxy_million.toFixed(2)} M IDR</div>
                    <div><strong>Hybrid (research):</strong> Full ${formatHorizonHours(row.hybrid_full_h)} · Blocked ${row.hybrid_blocked_h.toFixed(2)} h · Cost ${row.hybrid_cost_proxy_million.toFixed(2)} M IDR</div>
                  </div>
                </td>
              </tr>
            ` : ''}
          `;
        }).join('');

        const tbody = el('comparison-tbody');
        if (tbody) tbody.innerHTML = buildDesktopRows();
        const modalTbody = el('modal-comparison-tbody');
        if (modalTbody) modalTbody.innerHTML = buildDesktopRows();

        const mobileCards = el('mobile-option-cards');
        if (mobileCards) {
          mobileCards.innerHTML = DISPLAY_ORDER.map((optId) => {
            const row = byId.get(optId);
            const isPick = res.guarded_sandbox_option === optId;
            const isBase = optId === 'baseline';
            const dCost = optionDelta(row.physics_cost_proxy_million, base.physics_cost_proxy_million, isBase);
            const dCo2 = optionDelta(row.physics_co2_proxy_kg, base.physics_co2_proxy_kg, isBase);
            return `
              <article class="m-opt-card ${isPick ? 'is-pick' : ''}">
                <div class="m-opt-head">
                  <div>
                    <span class="opt-name">${escapeHtml(OPTION_LABELS[optId])}</span>
                    ${isPick ? '<span class="badge badge-brand">Guarded</span>' : ''}
                  </div>
                  <span class="badge badge-danger">${escapeHtml(row.actual_decision)}</span>
                </div>
                <dl class="m-opt-dl">
                  <div><dt>Full (no transfer)</dt><dd>${formatHorizonHours(row.physics_full_h)}</dd></div>
                  <div><dt>First discharge</dt><dd>${formatHorizonHours(row.physics_release_h)}</dd></div>
                  <div><dt>Blocked equiv.</dt><dd>${row.physics_blocked_h.toFixed(2)} h</dd></div>
                  <div><dt>Delta Cost / CO2</dt><dd>${formatSignedDelta(dCost, 2, 'M')} / ${formatSignedDelta(dCo2, 1, 'kg')}</dd></div>
                </dl>
              </article>
            `;
          }).join('');
        }
      }

      function renderEditorFields() {
        const container = el('editor-fields-container');
        if (!container) return;
        const groups = ['Inventory', 'Vessel', 'Metocean', 'Geology & rate'];
        container.innerHTML = groups.map((grp) => {
          const items = state.data.fields.filter((f) => f.group === grp && (state.showAdvancedFields || f.tier === 'basic'));
          if (items.length === 0) return '';
          return `
            <fieldset class="field-group">
              <legend>${escapeHtml(grp)}</legend>
              <div class="field-grid">
                ${items.map((f) => `
                  <div class="field-item">
                    <label for="field-${f.key}">
                      <span>${escapeHtml(f.label)}</span>
                      <span class="field-unit">${escapeHtml(f.unit)}</span>
                    </label>
                    <input id="field-${f.key}" data-field-key="${f.key}" type="number" step="any" value="${state.draftParams[f.key]}" />
                    <span class="field-hint">${escapeHtml(f.constraint)} · train [${f.training_min.toFixed(2)}, ${f.training_max.toFixed(2)}]</span>
                  </div>
                `).join('')}
              </div>
            </fieldset>
          `;
        }).join('');

        const errBox = el('editor-validation-error');
        const err = validateDraftParams(state.draftParams);
        if (errBox) {
          errBox.hidden = !err;
          errBox.textContent = err || '';
        }
      }

      function render() {
        const res = state.lastRun.result;
        const byId = new Map(res.options.map((o) => [o.option, o]));
        const base = byId.get('baseline');
        const pick = byId.get(res.guarded_sandbox_option);
        const activePreset = state.data.presets.find((p) => p.id === state.activePresetId);
        const stale = getIsStale();
        const presetDiffers = state.selectedPresetId !== state.activePresetId;

        if (el('header-preset-label') && activePreset) {
          el('header-preset-label').textContent = activePreset.label;
        }
        if (el('header-run-time')) {
          el('header-run-time').textContent = `Run ${state.lastRun.evaluatedAt.slice(11, 19)} UTC${stale ? ' · Stale' : ''}`;
        }

        const draftBadge = el('draft-state-badge');
        if (draftBadge) {
          draftBadge.textContent = presetDiffers ? 'Selected preset not loaded' : stale ? 'Draft edited (stale)' : 'Matches last run';
          draftBadge.className = `badge ${presetDiffers || stale ? 'badge-warning' : 'badge-neutral'}`;
        }

        const staleBanner = el('stale-banner');
        if (staleBanner) {
          staleBanner.hidden = !stale || Boolean(state.forecastError);
          const staleMsg = el('stale-banner-msg');
          if (staleMsg) staleMsg.textContent = `Stale result: draft parameters differ from last evaluated run (${state.lastRun.evaluatedAt}).`;
        }

        const errBanner = el('forecast-error-banner');
        if (errBanner) {
          errBanner.hidden = !state.forecastError;
          const errMsg = el('forecast-error-msg');
          if (errMsg) errMsg.textContent = state.forecastError || '';
        }

        const noteBanner = el('action-note-banner');
        if (noteBanner) {
          noteBanner.hidden = !state.actionNote || Boolean(state.forecastError);
          const noteMsg = el('action-note-msg');
          if (noteMsg) noteMsg.textContent = state.actionNote || '';
        }

        // Alert and support badges
        const alertBadge = el('alert-state-badge');
        if (alertBadge) {
          alertBadge.textContent = formatAlertState(res.risk4.guarded_alert);
          alertBadge.className = `badge ${res.risk4.guarded_alert ? 'badge-danger' : 'badge-brand'}`;
        }
        const supportBadge = el('support-state-badge');
        if (supportBadge) {
          const oodCount = res.outside_training_marginal_range.length;
          supportBadge.textContent = oodCount > 0
            ? `Outside support (${oodCount} keys) · Physics fallback`
            : 'Inside F15 marginal bounds';
          supportBadge.className = `badge ${oodCount > 0 ? 'badge-warning' : 'badge-neutral'}`;
        }

        // Risk headline and point-estimate gap
        const fullPrecedesRelease = base.physics_full_h < base.physics_release_h - 1e-6;
        const gap = describePointGap(base.physics_full_h, base.physics_release_h);
        if (el('risk-headline')) {
          el('risk-headline').textContent = fullPrecedesRelease
            ? 'Storage projected to fill before first simulated discharge'
            : 'First simulated discharge precedes projected no-transfer fill';
        }
        if (el('risk-subline')) {
          const score = res.risk4.ai_score_uncalibrated_research.toFixed(4);
          el('risk-subline').innerHTML = gap
            ? `Point-estimate gap: <strong class="tabular-nums">${escapeHtml(gap.text)}</strong> (discharge minus full; not rig downtime). Uncalibrated AI score: <span class="tabular-nums">${score}</span>.`
            : `No pre-discharge tank exhaustion gap in baseline physics. Uncalibrated AI score: <span class="tabular-nums">${score}</span>.`;
        }

        // Fill gauge
        const fillPct = state.draftParams.cap > 0 ? Math.min(100, Math.max(0, (state.draftParams.fill / state.draftParams.cap) * 100)) : 0;
        if (el('fill-ratio-text')) el('fill-ratio-text').textContent = `${state.draftParams.fill.toFixed(2)} / ${state.draftParams.cap.toFixed(2)} m3`;
        if (el('fill-pct-text')) el('fill-pct-text').textContent = `${fillPct.toFixed(1)}% synthetic initial ratio (not live telemetry)`;
        const fillBar = el('fill-progress-fill');
        if (fillBar) {
          fillBar.style.width = `${fillPct}%`;
          fillBar.dataset.high = fillPct >= 80 ? 'true' : 'false';
        }
        const fillRole = el('fill-progressbar');
        if (fillRole) fillRole.setAttribute('aria-valuenow', String(Math.round(fillPct)));

        // 4 KPI values
        if (el('kpi-full-val')) el('kpi-full-val').textContent = formatHorizonHours(base.physics_full_h);
        if (el('kpi-full-band')) el('kpi-full-band').textContent = `90th synth. range: ${base.full_validation_error_band_h[0].toFixed(2)}-${base.full_validation_error_band_h[1].toFixed(2)} h`;
        if (el('kpi-release-val')) el('kpi-release-val').textContent = formatHorizonHours(base.physics_release_h);
        if (el('kpi-release-band')) el('kpi-release-band').textContent = `90th synth. range: ${base.release_validation_error_band_h[0].toFixed(2)}-${base.release_validation_error_band_h[1].toFixed(2)} h`;
        if (el('kpi-blocked-val')) el('kpi-blocked-val').textContent = `${base.physics_blocked_h.toFixed(2)} h`;

        const dPickCost = optionDelta(pick.physics_cost_proxy_million, base.physics_cost_proxy_million, res.guarded_sandbox_option === 'baseline');
        const dPickCo2 = optionDelta(pick.physics_co2_proxy_kg, base.physics_co2_proxy_kg, res.guarded_sandbox_option === 'baseline');
        if (el('kpi-pick-val')) el('kpi-pick-val').textContent = OPTION_LABELS[res.guarded_sandbox_option];
        if (el('kpi-pick-sub')) el('kpi-pick-sub').textContent = `Delta Cost ${formatSignedDelta(dPickCost, 2, 'M IDR')} · Actual: HOLD`;

        // Guarded callout bar
        if (el('guarded-summary-title')) {
          el('guarded-summary-title').textContent = `Locked policy selection: ${OPTION_LABELS[res.guarded_sandbox_option]} (Delta Cost ${formatSignedDelta(dPickCost, 2, 'M IDR')}, Delta CO2 ${formatSignedDelta(dPickCo2, 1, 'kg')})`;
        }
        if (el('guarded-summary-sub')) {
          el('guarded-summary-sub').textContent = `Policy switch: ${res.ai_policy_switch ? 'Applied' : 'No (physics selection retained)'} · Actual decision: HOLD (HSSE unknown).`;
        }

        // Optional spatial/telemetry inspector slots (used by Variant C)
        if (el('inspector-wind-val')) el('inspector-wind-val').textContent = `${state.draftParams.wind.toFixed(2)} / ${state.draftParams.wind_limit.toFixed(0)} m/s`;
        if (el('inspector-wave-val')) el('inspector-wave-val').textContent = `${state.draftParams.wave.toFixed(2)} / ${state.draftParams.wave_limit.toFixed(0)} m Hs`;
        if (el('inspector-rate-val')) el('inspector-rate-val').textContent = `${state.draftParams.rate.toFixed(2)} m3/h`;
        if (el('inspector-eta-val')) el('inspector-eta-val').textContent = `${state.draftParams.eta.toFixed(2)} h (+1.5 h setup)`;
        if (el('inspector-transfer-val')) el('inspector-transfer-val').textContent = `${state.draftParams.transfer_rate.toFixed(2)} m3/h · Booked ${state.draftParams.booked.toFixed(2)} m3`;
        if (el('inspector-ood-list')) {
          el('inspector-ood-list').textContent = res.outside_training_marginal_range.length > 0
            ? res.outside_training_marginal_range.join(', ')
            : 'None (inside 20-key marginal F15 bounds)';
        }

        // Engine metadata in sidebar
        if (el('engine-sha-short')) el('engine-sha-short').textContent = String(state.data.model_sha256 || '').slice(0, 16) + '...';

        // Legend & button states
        const bandBtn = el('toggle-bands-btn');
        if (bandBtn) {
          bandBtn.setAttribute('aria-pressed', String(state.showResidualBands));
          bandBtn.textContent = state.showResidualBands ? 'Hide residual ranges' : 'Show residual ranges';
        }
        const tableBtn = el('toggle-chart-table-btn');
        if (tableBtn) {
          tableBtn.setAttribute('aria-pressed', String(state.showDataTable));
          tableBtn.textContent = state.showDataTable ? 'Show chart' : 'Data table';
        }
        const legendBands = el('legend-residual-items');
        if (legendBands) legendBands.hidden = !state.showResidualBands;

        renderComparisonTables();
        if (!document.activeElement || !el('editor-fields-container')?.contains(document.activeElement)) {
          renderEditorFields();
        } else {
          const errBox = el('editor-validation-error');
          const err = validateDraftParams(state.draftParams);
          if (errBox) {
            errBox.hidden = !err;
            errBox.textContent = err || '';
          }
        }
        syncChart();
      }

      // Wire preset selector
      const selectEl = el('preset-select');
      if (selectEl) {
        selectEl.innerHTML = state.data.presets
          .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`)
          .join('');
        selectEl.value = state.selectedPresetId;
        selectEl.addEventListener('change', (e) => {
          state.selectedPresetId = e.target.value;
          render();
        });
      }

      function executeRun() {
        const validationErr = validateDraftParams(state.draftParams);
        if (validationErr) {
          state.forecastError = validationErr;
          render();
          return;
        }
        const matchingPreset = state.data.presets.find((p) => paramsEqual(p.params, state.draftParams));
        if (matchingPreset) {
          state.activePresetId = matchingPreset.id;
          state.selectedPresetId = matchingPreset.id;
          state.lastRun = {
            presetId: matchingPreset.id,
            input: { ...matchingPreset.params },
            result: matchingPreset.result,
            evaluatedAt: '2026-11-27 14:42:00 UTC',
          };
          state.forecastError = null;
          state.actionNote = null;
          render();
          return;
        }
        // Honest behavior when custom-edited offline without FastAPI inference server
        state.forecastError = 'Custom 20-key edits require the live local FastAPI Phase 6 backend (/api/forecast). Previous verified run is preserved below and marked stale.';
        render();
      }

      el('load-preset-btn')?.addEventListener('click', () => {
        const found = state.data.presets.find((p) => p.id === state.selectedPresetId);
        if (!found) return;
        state.activePresetId = found.id;
        state.draftParams = { ...found.params };
        state.forecastError = null;
        state.actionNote = `Loaded preset "${found.label}" into draft. Click Run forecast to evaluate.`;
        render();
      });

      el('reset-btn')?.addEventListener('click', () => {
        const found = state.data.presets.find((p) => p.id === state.activePresetId) || state.data.presets[0];
        state.draftParams = { ...found.params };
        state.forecastError = null;
        state.actionNote = `Draft reset to exact fixture "${found.label}".`;
        render();
      });

      document.querySelectorAll('[data-run-forecast]').forEach((btn) => {
        btn.addEventListener('click', executeRun);
      });

      el('toggle-bands-btn')?.addEventListener('click', () => {
        state.showResidualBands = !state.showResidualBands;
        render();
      });

      el('toggle-chart-table-btn')?.addEventListener('click', () => {
        state.showDataTable = !state.showDataTable;
        render();
      });

      el('dismiss-note-btn')?.addEventListener('click', () => {
        state.actionNote = null;
        render();
      });

      // Expandable option rows
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-expand-opt]');
        if (!btn) return;
        const optId = btn.getAttribute('data-expand-opt');
        state.expandedOptions[optId] = !state.expandedOptions[optId];
        renderComparisonTables();
      });

      // Editor field changes
      el('editor-fields-container')?.addEventListener('input', (e) => {
        const inp = e.target.closest('input[data-field-key]');
        if (!inp) return;
        const key = inp.getAttribute('data-field-key');
        const num = Number(inp.value);
        state.draftParams[key] = Number.isFinite(num) ? num : NaN;
        state.forecastError = null;
        render();
      });

      el('toggle-advanced-btn')?.addEventListener('click', () => {
        state.showAdvancedFields = !state.showAdvancedFields;
        const btn = el('toggle-advanced-btn');
        if (btn) btn.textContent = state.showAdvancedFields ? 'Hide advanced keys' : 'Show all 20 keys';
        renderEditorFields();
      });

      // Accessible Dialog / Drawer helpers with Escape + focus return
      function wireModal(openBtns, closeBtns, backdropEl, dialogEl) {
        let lastTrigger = null;
        const open = (trigger) => {
          lastTrigger = trigger || document.activeElement;
          backdropEl.hidden = false;
          dialogEl.hidden = false;
          const firstFocusable = dialogEl.querySelector('button, input, textarea, select, [tabindex]');
          if (firstFocusable) firstFocusable.focus();
        };
        const close = () => {
          backdropEl.hidden = true;
          dialogEl.hidden = true;
          if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
        };
        openBtns.forEach((b) => b?.addEventListener('click', () => open(b)));
        closeBtns.forEach((b) => b?.addEventListener('click', close));
        backdropEl?.addEventListener('click', close);
        return { open, close, isOpen: () => !dialogEl.hidden };
      }

      const editorModal = wireModal(
        [...document.querySelectorAll('[data-open-editor]')],
        [...document.querySelectorAll('[data-close-editor]')],
        el('editor-backdrop'),
        el('editor-drawer')
      );

      const importModal = wireModal(
        [el('open-import-btn')],
        [...document.querySelectorAll('[data-close-import]')],
        el('import-backdrop'),
        el('import-dialog')
      );

      const tableModal = el('table-dialog')
        ? wireModal([el('open-mobile-table-btn')], [...document.querySelectorAll('[data-close-table]')], el('table-backdrop'), el('table-dialog'))
        : null;

      const navModal = el('mobile-nav-drawer')
        ? wireModal([el('open-nav-btn')], [...document.querySelectorAll('[data-close-nav]')], el('mobile-nav-backdrop'), el('mobile-nav-drawer'))
        : null;

      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (importModal.isOpen()) importModal.close();
        else if (editorModal.isOpen()) editorModal.close();
        else if (tableModal && tableModal.isOpen()) tableModal.close();
        else if (navModal && navModal.isOpen()) navModal.close();
      });

      el('import-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = el('import-textarea')?.value || '';
        const errBox = el('import-error');
        try {
          const parsed = JSON.parse(raw);
          const candidate = parsed && parsed.input ? parsed.input : parsed;
          const missing = ENGINE_KEYS.filter((k) => !(k in candidate));
          const extra = Object.keys(candidate || {}).filter((k) => !ENGINE_KEYS.includes(k));
          if (missing.length || extra.length) {
            throw new Error(`Exact 20 engine keys required. Missing: ${missing.join(', ') || 'none'}. Extra: ${extra.join(', ') || 'none'}.`);
          }
          const next = {};
          for (const k of ENGINE_KEYS) {
            if (typeof candidate[k] !== 'number' || !Number.isFinite(candidate[k])) {
              throw new Error(`Key "${k}" must be a finite number.`);
            }
            next[k] = candidate[k];
          }
          const cErr = validateDraftParams(next);
          if (cErr) throw new Error(cErr);
          state.draftParams = next;
          state.forecastError = null;
          state.actionNote = 'Imported valid 20-key scenario into draft. Click Run forecast to evaluate.';
          if (errBox) errBox.hidden = true;
          importModal.close();
          render();
        } catch (err) {
          if (errBox) {
            errBox.hidden = false;
            errBox.textContent = err.message;
          }
        }
      });

      el('engine-details-toggle')?.addEventListener('click', (e) => {
        const panel = el('engine-details-panel');
        if (!panel) return;
        const nextOpen = panel.hidden;
        panel.hidden = !nextOpen;
        e.currentTarget.setAttribute('aria-expanded', String(nextOpen));
      });

      window.addEventListener('resize', () => {
        if (chart && !state.showDataTable) chart.resize();
      });

      render();
      if (document.fonts) await document.fonts.ready;
      if (chart) chart.resize();
      window.__PROTOTYPE_READY__ = true;
      window.__PROTOTYPE_API__ = { state, render };
    },
  };
})();
