export const CHART_COLORS = {
  ink: '#13263A',
  inkSecondary: '#40566C',
  inkMuted: '#52677B',
  line: '#D6E0E9',
  surface: '#FFFFFF',
  surfaceSubtle: '#F7FAFC',
  brand: '#086E80',
  physics: '#08788A',
  physicsFill: 'rgba(8, 120, 138, 0.16)',
  physicsBorder: 'rgba(8, 120, 138, 0.55)',
  pureMl: '#6250AE',
  pureMlFill: 'rgba(98, 80, 174, 0.14)',
  hybrid: '#94600B',
  discharge: '#94600B',
  dischargeFill: 'rgba(148, 96, 11, 0.15)',
  dischargeBorder: 'rgba(148, 96, 11, 0.55)',
  danger: '#A12A35',
  warning: '#855108',
  success: '#176849',
  wowBar: '#6250AE',
} as const;

export const BASE_TEXT_STYLE = {
  fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
  color: CHART_COLORS.ink,
  fontSize: 12,
} as const;

export const BASE_TOOLTIP = {
  backgroundColor: '#FFFFFF',
  borderColor: '#71869A',
  borderWidth: 1,
  textStyle: {
    color: '#13263A',
    fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
    fontSize: 12,
  },
  extraCssText: 'box-shadow: 0 8px 24px rgba(19, 38, 58, 0.14); border-radius: 8px;',
} as const;

export const BASE_AXIS = {
  axisLine: { lineStyle: { color: CHART_COLORS.inkMuted, width: 1 } },
  axisTick: { lineStyle: { color: CHART_COLORS.inkMuted } },
  axisLabel: { color: CHART_COLORS.inkSecondary, fontSize: 12 },
  splitLine: { lineStyle: { color: CHART_COLORS.line, type: 'dashed' as const } },
  nameTextStyle: { color: CHART_COLORS.inkSecondary, fontSize: 12, fontWeight: 500 },
} as const;
