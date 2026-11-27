export const CHART_COLORS = {
  ink: '#13263A',
  inkSecondary: '#3F556B',
  inkMuted: '#52677B',
  line: '#DAE3EC',
  lineStrong: '#BAC7D5',
  surface: '#FFFFFF',
  surfaceSubtle: '#F7FAFC',
  brand: '#086E80',
  physics: '#08788A',
  physicsFill: 'rgba(8, 120, 138, 0.14)',
  physicsBorder: 'rgba(8, 120, 138, 0.48)',
  pureMl: '#6250AE',
  pureMlFill: 'rgba(98, 80, 174, 0.14)',
  hybrid: '#94600B',
  discharge: '#94600B',
  dischargeFill: 'rgba(148, 96, 11, 0.13)',
  dischargeBorder: 'rgba(148, 96, 11, 0.48)',
  danger: '#A12A35',
  alertZoneFill: 'rgba(161, 42, 53, 0.045)',
  warning: '#855108',
  success: '#176849',
  wowBar: '#6250AE',
} as const;

export const BASE_TEXT_STYLE = {
  fontFamily: '"Inter Variable", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  color: CHART_COLORS.ink,
  fontSize: 12,
} as const;

export const BASE_TOOLTIP = {
  backgroundColor: '#FFFFFF',
  borderColor: '#6F8499',
  borderWidth: 1,
  textStyle: {
    color: '#13263A',
    fontFamily: '"Inter Variable", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 12,
  },
  extraCssText: 'box-shadow: 0 10px 28px rgba(19, 38, 58, 0.14); border-radius: 8px;',
} as const;

export const BASE_AXIS = {
  axisLine: { lineStyle: { color: CHART_COLORS.inkMuted, width: 1 } },
  axisTick: { lineStyle: { color: CHART_COLORS.inkMuted } },
  axisLabel: { color: CHART_COLORS.inkSecondary, fontSize: 12 },
  splitLine: { lineStyle: { color: CHART_COLORS.line, type: 'dashed' as const } },
  nameTextStyle: { color: CHART_COLORS.inkSecondary, fontSize: 12, fontWeight: 500 },
} as const;
