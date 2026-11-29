import { useMemo, useState } from 'react';
import {
  BarChart3,
  Flame,
  Palette,
  Sparkles,
  Table2,
  TrendingDown,
  Users,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { classifyAqi } from '../domain/aqi';
import { triggerHaptic } from '../domain/haptics';
import { buildThirtyDayExposureTrends } from '../domain/impact';
import type {
  AirQualitySnapshot,
  AqiScale,
  ExposureTrendPoint,
  HouseholdProfile,
  PaletteMode,
} from '../domain/types';

interface PollutionAnalyticsProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  paletteMode?: PaletteMode;
  profile: HouseholdProfile;
  selectedActionIds: string[];
  communityHouseholds: number;
  streakDays: number;
}

type TrendRange = '24h' | '7d';
type ExposureMetricMode = 'reduction' | 'dose';
type CrazyPaletteId = 'hyper-acid' | 'radioactive' | 'plasma' | 'uv-glitch';

interface CrazyPalette {
  id: CrazyPaletteId;
  name: string;
  personalStart: string;
  personalEnd: string;
  personalStroke: string;
  communityStart: string;
  communityEnd: string;
  communityStroke: string;
  barStart: string;
  barEnd: string;
  baselineStroke: string;
  trajStart: string;
  trajEnd: string;
  glowCss: string;
}

const CRAZY_PALETTES: Record<CrazyPaletteId, CrazyPalette> = {
  'hyper-acid': {
    id: 'hyper-acid',
    name: 'Hyper-Acid',
    personalStart: '#FF00E5',
    personalEnd: '#CCFF00',
    personalStroke: '#CCFF00',
    communityStart: '#00F5FF',
    communityEnd: '#8B5CF6',
    communityStroke: '#00F5FF',
    barStart: '#FF5E00',
    barEnd: '#FF007F',
    baselineStroke: '#FAFF00',
    trajStart: '#FF00E5',
    trajEnd: '#00F5FF',
    glowCss: 'rgba(255, 0, 229, 0.22)',
  },
  radioactive: {
    id: 'radioactive',
    name: 'Radioactive',
    personalStart: '#39FF14',
    personalEnd: '#00FFCC',
    personalStroke: '#39FF14',
    communityStart: '#FF10F0',
    communityEnd: '#FF4D00',
    communityStroke: '#FF10F0',
    barStart: '#B026FF',
    barEnd: '#00E5FF',
    baselineStroke: '#FFE600',
    trajStart: '#39FF14',
    trajEnd: '#B026FF',
    glowCss: 'rgba(57, 255, 20, 0.22)',
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma Sunset',
    personalStart: '#FFE600',
    personalEnd: '#FF005C',
    personalStroke: '#FFE600',
    communityStart: '#00FFD1',
    communityEnd: '#2979FF',
    communityStroke: '#00FFD1',
    barStart: '#7CFF00',
    barEnd: '#00C2FF',
    baselineStroke: '#FF7B00',
    trajStart: '#FF005C',
    trajEnd: '#FFE600',
    glowCss: 'rgba(255, 0, 92, 0.22)',
  },
  'uv-glitch': {
    id: 'uv-glitch',
    name: 'UV Glitch',
    personalStart: '#FF3D71',
    personalEnd: '#D4FF00',
    personalStroke: '#D4FF00',
    communityStart: '#7B61FF',
    communityEnd: '#00E5FF',
    communityStroke: '#A78BFA',
    barStart: '#FF00C8',
    barEnd: '#00FFA3',
    baselineStroke: '#00F0FF',
    trajStart: '#7B61FF',
    trajEnd: '#D4FF00',
    glowCss: 'rgba(123, 97, 255, 0.24)',
  },
};

function ExposureTooltip({
  active,
  payload,
  metricMode,
  palette,
}: {
  active?: boolean;
  payload?: Array<{ payload: ExposureTrendPoint }>;
  metricMode: ExposureMetricMode;
  palette: CrazyPalette;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div
      className="rounded-xl border bg-[#080B10]/95 p-3 text-xs shadow-2xl backdrop-blur-xl"
      style={{ borderColor: `${palette.personalStroke}55` }}
    >
      <p className="font-mono font-bold text-white">
        {pt.dateLabel}{' '}
        <span className="font-normal text-[#92A0B2]">
          · Ambient PM2.5 {pt.ambientPm25} µg/m³
        </span>
      </p>
      <div className="mt-2 space-y-1 font-mono tabular-nums">
        {metricMode === 'reduction' ? (
          <>
            <p style={{ color: palette.personalStroke }}>
              Personal Reduction: <strong>{pt.personalReductionPct}%</strong>
            </p>
            <p style={{ color: palette.communityStroke }}>
              Community Average: <strong>{pt.communityReductionPct}%</strong>
            </p>
            <p style={{ color: palette.barStart }}>
              Advantage vs Cohort:{' '}
              <strong>
                {pt.deltaVsCommunityPct >= 0 ? '+' : ''}
                {pt.deltaVsCommunityPct}%
              </strong>
            </p>
          </>
        ) : (
          <>
            <p style={{ color: palette.personalStroke }}>
              Your Daily Dose: <strong>{pt.personalDoseUg} µg/day</strong>
            </p>
            <p style={{ color: palette.communityStroke }}>
              Community Avg Dose: <strong>{pt.communityDoseUg} µg/day</strong>
            </p>
            <p style={{ color: palette.baselineStroke }}>
              Unmitigated Baseline: <strong>{pt.unmitigatedDoseUg} µg/day</strong>
            </p>
            <p style={{ color: palette.barStart }}>
              Avoided Load: <strong>-{pt.ugSavedVsBaseline} µg/day</strong>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Recharts-powered Pollution & 30-Day Exposure Reduction Analytics suite with
 * switchable high-voltage electric color combos, interactive tooltips,
 * PM2.5/PM10 dispersion telemetry, and WCAG 2.2 AA Data Table toggles.
 */
export function PollutionAnalytics({
  snapshot,
  scale,
  paletteMode = 'standard',
  profile,
  selectedActionIds,
  communityHouseholds,
  streakDays,
}: PollutionAnalyticsProps) {
  const [range, setRange] = useState<TrendRange>('24h');
  const [showTrajTable, setShowTrajTable] = useState(false);
  const [showExposureTable, setShowExposureTable] = useState(false);
  const [metricMode, setMetricMode] = useState<ExposureMetricMode>('reduction');
  const [crazyPaletteId, setCrazyPaletteId] =
    useState<CrazyPaletteId>('hyper-acid');

  const activePalette = CRAZY_PALETTES[crazyPaletteId];

  const exposureSeries = useMemo(
    () =>
      buildThirtyDayExposureTrends({
        cityId: snapshot.location.id,
        ambientPm25: snapshot.pollutants.pm25,
        profile,
        selectedActionIds,
        communityHouseholds,
        streakDays,
      }),
    [
      snapshot.location.id,
      snapshot.pollutants.pm25,
      profile,
      selectedActionIds,
      communityHouseholds,
      streakDays,
    ],
  );

  const exposureStats = useMemo(() => {
    const count = Math.max(1, exposureSeries.length);
    const avgPersonal = Math.round(
      exposureSeries.reduce((sum, p) => sum + p.personalReductionPct, 0) / count,
    );
    const avgCommunity = Math.round(
      exposureSeries.reduce((sum, p) => sum + p.communityReductionPct, 0) / count,
    );
    const totalUgSaved = exposureSeries.reduce(
      (sum, p) => sum + p.ugSavedVsBaseline,
      0,
    );
    return {
      avgPersonal,
      avgCommunity,
      deltaPct: avgPersonal - avgCommunity,
      totalMgSaved: Math.round((totalUgSaved / 1000) * 10) / 10,
      todayPoint: exposureSeries[exposureSeries.length - 1],
    };
  }, [exposureSeries]);

  const series = useMemo(() => {
    if (range === '7d' && snapshot.daily && snapshot.daily.length > 0) {
      return snapshot.daily.map((d) => ({
        label: d.dayLabel,
        aqi: scale === 'india' ? d.avgIndiaAqi : d.avgUsAqi,
        pm25: d.avgPm25,
        pm10: d.avgPm10,
        note: d.isForecast ? 'Forecast' : 'Measured',
      }));
    }

    return snapshot.hourly.slice(0, 24).map((h) => ({
      label: h.hourLabel,
      aqi: scale === 'india' ? h.indiaAqi : h.usAqi,
      pm25: h.pm25,
      pm10: h.pm10 ?? Math.round(h.pm25 * 1.4),
      note: 'Hourly',
    }));
  }, [range, snapshot.daily, snapshot.hourly, scale]);

  const pollutantCards = useMemo(() => {
    const p = snapshot.pollutants;
    return [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: p.pm25,
        unit: 'µg/m³',
        limit: 35,
        desc: 'Combustion aerosols that reach deep alveoli.',
      },
      {
        code: 'PM10',
        name: 'Coarse Dust',
        value: p.pm10,
        unit: 'µg/m³',
        limit: 100,
        desc: 'Road dust, construction debris & pollen.',
      },
      {
        code: 'NO₂',
        name: 'Nitrogen Dioxide',
        value: p.no2,
        unit: 'µg/m³',
        limit: 40,
        desc: 'Diesel & rush-hour traffic exhaust marker.',
      },
      {
        code: 'O₃',
        name: 'Ground-Level Ozone',
        value: p.o3,
        unit: 'µg/m³',
        limit: 100,
        desc: 'Photochemical smog peaking on sunny afternoons.',
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: p.so2,
        unit: 'µg/m³',
        limit: 40,
        desc: 'Industrial & power-plant combustion gas.',
      },
      {
        code: 'CO',
        name: 'Carbon Monoxide',
        value: p.co,
        unit: 'µg/m³',
        limit: 4000,
        desc: 'Incomplete fuel burn from idling traffic.',
      },
    ];
  }, [snapshot.pollutants]);

  const ratioPm25ToPm10 = Math.min(
    100,
    Math.round(
      (snapshot.pollutants.pm25 / Math.max(snapshot.pollutants.pm10, 1)) * 100,
    ),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Recharts 30-Day Personal Exposure Reduction vs Community Averages */}
      <section
        aria-labelledby="exposure-30d-heading"
        className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0F172A] p-5 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[110px]"
          style={{ backgroundColor: activePalette.glowCss }}
        />

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p
              className="font-mono text-[11px] font-bold tracking-wider"
              style={{ color: activePalette.personalStroke }}
            >
              30-DAY PERSONAL VS COMMUNITY EXPOSURE ANALYTICS
            </p>
            <h2
              id="exposure-30d-heading"
              className="mt-1 text-xl font-bold text-white"
            >
              Personal Exposure Reduction vs. Community Average
            </h2>
            <p className="mt-1 text-xs text-[#92A0B2]">
              Modeled 30-day trajectory for {snapshot.location.name} anchored to
              live PM2.5 ({snapshot.pollutants.pm25} µg/m³), your{' '}
              {selectedActionIds.length} active commitments, and{' '}
              {communityHouseholds}-household regional cohort benchmarks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Mode Toggle */}
            <div
              role="group"
              aria-label="Exposure chart metric"
              className="inline-flex rounded-xl border border-white/[0.1] bg-[#080B10] p-1"
            >
              <button
                type="button"
                aria-pressed={metricMode === 'reduction'}
                onClick={() => {
                  triggerHaptic('light');
                  setMetricMode('reduction');
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  metricMode === 'reduction'
                    ? 'bg-[#18222D] text-white'
                    : 'text-[#92A0B2] hover:text-white'
                }`}
              >
                Reduction %
              </button>
              <button
                type="button"
                aria-pressed={metricMode === 'dose'}
                onClick={() => {
                  triggerHaptic('light');
                  setMetricMode('dose');
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  metricMode === 'dose'
                    ? 'bg-[#18222D] text-white'
                    : 'text-[#92A0B2] hover:text-white'
                }`}
              >
                Inhaled µg/day
              </button>
            </div>

            <button
              type="button"
              aria-pressed={showExposureTable}
              onClick={() => {
                triggerHaptic('light');
                setShowExposureTable((prev) => !prev);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#18222D] px-3 text-xs font-semibold text-white transition-colors hover:border-white/25 whitespace-nowrap cursor-pointer"
            >
              {showExposureTable ? (
                <>
                  <BarChart3 className="h-3.5 w-3.5" style={{ color: activePalette.personalStroke }} aria-hidden="true" />
                  <span>Chart</span>
                </>
              ) : (
                <>
                  <Table2 className="h-3.5 w-3.5" style={{ color: activePalette.communityStroke }} aria-hidden="true" />
                  <span>30-Day Table</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Crazy Color Combo Picker Bar */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.08] py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6D1DE]">
              <Palette className="h-3.5 w-3.5" style={{ color: activePalette.personalStart }} aria-hidden="true" />
              <span>Color Combo:</span>
            </span>
            {(Object.values(CRAZY_PALETTES) as CrazyPalette[]).map((combo) => {
              const selected = combo.id === crazyPaletteId;
              return (
                <button
                  key={combo.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    triggerHaptic('medium');
                    setCrazyPaletteId(combo.id);
                  }}
                  className={`inline-flex min-h-[32px] items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'border-white/40 bg-[#18222D] text-white shadow-md'
                      : 'border-white/10 bg-[#080B10]/70 text-[#92A0B2] hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-5 rounded-sm"
                    style={{
                      background: `linear-gradient(90deg, ${combo.personalStart}, ${combo.personalEnd}, ${combo.communityStart})`,
                    }}
                  />
                  <span>{combo.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#C6D1DE]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activePalette.personalStroke }}
                aria-hidden="true"
              />
              Personal Reduction
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activePalette.communityStroke }}
                aria-hidden="true"
              />
              Community Avg
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: activePalette.barStart }}
                aria-hidden="true"
              />
              {metricMode === 'reduction' ? 'Cohort Delta' : 'Daily Avoided'}
            </span>
          </div>
        </div>

        {/* 30-Day Summary KPI Strip */}
        <div className="relative z-10 mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#080B10]/80 p-4">
            <div className="flex items-center justify-between text-xs text-[#92A0B2]">
              <span>30-Day Personal Reduction</span>
              <TrendingDown
                className="h-4 w-4"
                style={{ color: activePalette.personalStroke }}
                aria-hidden="true"
              />
            </div>
            <p
              data-testid="thirty-day-personal-avg"
              className="mt-1.5 font-mono text-2xl font-bold tabular-nums"
              style={{ color: activePalette.personalStroke }}
            >
              -{exposureStats.avgPersonal}%
            </p>
            <p className="mt-0.5 text-[11px] text-[#92A0B2] tabular-nums">
              Today: -{exposureStats.todayPoint?.personalReductionPct ?? 0}% vs
              unmitigated baseline
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#080B10]/80 p-4">
            <div className="flex items-center justify-between text-xs text-[#92A0B2]">
              <span>vs. Community Average</span>
              <Users
                className="h-4 w-4"
                style={{ color: activePalette.communityStroke }}
                aria-hidden="true"
              />
            </div>
            <p
              className="mt-1.5 font-mono text-2xl font-bold tabular-nums"
              style={{ color: activePalette.communityStroke }}
            >
              {exposureStats.deltaPct >= 0 ? '+' : ''}
              {exposureStats.deltaPct}%
            </p>
            <p className="mt-0.5 text-[11px] text-[#92A0B2] tabular-nums">
              Neighborhood avg: -{exposureStats.avgCommunity}% exposure drop
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#080B10]/80 p-4">
            <div className="flex items-center justify-between text-xs text-[#92A0B2]">
              <span>30-Day PM2.5 Load Avoided</span>
              <Flame
                className="h-4 w-4"
                style={{ color: activePalette.barStart }}
                aria-hidden="true"
              />
            </div>
            <p
              className="mt-1.5 font-mono text-2xl font-bold tabular-nums"
              style={{ color: activePalette.barStart }}
            >
              {exposureStats.totalMgSaved}
              <span className="ml-1 text-xs font-normal text-[#92A0B2]">
                mg PM2.5
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#92A0B2]">
              Cumulative particulate mass kept out of your lungs
            </p>
          </div>
        </div>

        {/* Main Recharts Composed Chart or Accessible 30-Day Data Table */}
        {showExposureTable ? (
          <div className="relative z-10 mt-5 max-h-[340px] overflow-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-white/[0.08] bg-[#080B10] text-[#92A0B2]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Ambient PM2.5</th>
                  <th className="px-4 py-3 font-semibold">Personal Drop</th>
                  <th className="px-4 py-3 font-semibold">Community Avg</th>
                  <th className="px-4 py-3 font-semibold">Your Dose</th>
                  <th className="px-4 py-3 font-semibold">Community Dose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                {exposureSeries.map((row) => (
                  <tr key={row.dayIndex} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2 text-white">{row.dateLabel}</td>
                    <td className="px-4 py-2 text-[#92A0B2]">
                      {row.ambientPm25} µg/m³
                    </td>
                    <td
                      className="px-4 py-2 font-bold"
                      style={{ color: activePalette.personalStroke }}
                    >
                      -{row.personalReductionPct}%
                    </td>
                    <td
                      className="px-4 py-2 font-semibold"
                      style={{ color: activePalette.communityStroke }}
                    >
                      -{row.communityReductionPct}%
                    </td>
                    <td className="px-4 py-2 text-white">
                      {row.personalDoseUg} µg
                    </td>
                    <td className="px-4 py-2 text-[#92A0B2]">
                      {row.communityDoseUg} µg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            data-testid="recharts-exposure-30d"
            className="relative z-10 mt-5 h-[320px] w-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={exposureSeries}
                margin={{ top: 14, right: 16, left: -8, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="crazyPersonalFill" x1="0" y1="0" x2="1" y2="1">
                    <stop
                      offset="0%"
                      stopColor={activePalette.personalStart}
                      stopOpacity={0.55}
                    />
                    <stop
                      offset="100%"
                      stopColor={activePalette.personalEnd}
                      stopOpacity={0.04}
                    />
                  </linearGradient>
                  <linearGradient id="crazyPersonalStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={activePalette.personalStart} />
                    <stop offset="100%" stopColor={activePalette.personalEnd} />
                  </linearGradient>
                  <linearGradient id="crazyCommunityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={activePalette.communityStart}
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="100%"
                      stopColor={activePalette.communityEnd}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="crazyCommunityStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={activePalette.communityStart} />
                    <stop offset="100%" stopColor={activePalette.communityEnd} />
                  </linearGradient>
                  <linearGradient id="crazyBarFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={activePalette.barStart}
                      stopOpacity={0.85}
                    />
                    <stop
                      offset="100%"
                      stopColor={activePalette.barEnd}
                      stopOpacity={0.2}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="4 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="dateLabel"
                  stroke="#92A0B2"
                  tick={{ fill: '#92A0B2', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  interval={4}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <YAxis
                  stroke="#92A0B2"
                  tick={{ fill: '#92A0B2', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  unit={metricMode === 'reduction' ? '%' : ''}
                />
                <Tooltip
                  content={
                    <ExposureTooltip
                      metricMode={metricMode}
                      palette={activePalette}
                    />
                  }
                />

                {metricMode === 'reduction' ? (
                  <>
                    <ReferenceLine
                      y={exposureStats.avgCommunity}
                      stroke={activePalette.baselineStroke}
                      strokeDasharray="5 5"
                      strokeOpacity={0.65}
                    />
                    <Bar
                      dataKey="deltaVsCommunityPct"
                      name="Net Advantage vs Community"
                      fill="url(#crazyBarFill)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={14}
                    />
                    <Area
                      type="monotone"
                      dataKey="communityReductionPct"
                      name="Community Average %"
                      stroke="url(#crazyCommunityStroke)"
                      strokeWidth={2.5}
                      fill="url(#crazyCommunityFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="personalReductionPct"
                      name="Personal Exposure Reduction %"
                      stroke="url(#crazyPersonalStroke)"
                      strokeWidth={3.5}
                      fill="url(#crazyPersonalFill)"
                      activeDot={{
                        r: 6,
                        fill: activePalette.personalEnd,
                        stroke: '#080B10',
                        strokeWidth: 2,
                      }}
                    />
                  </>
                ) : (
                  <>
                    <Bar
                      dataKey="ugSavedVsBaseline"
                      name="Daily PM2.5 Avoided (µg)"
                      fill="url(#crazyBarFill)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={14}
                    />
                    <Line
                      type="monotone"
                      dataKey="unmitigatedDoseUg"
                      name="Unmitigated Baseline (µg/day)"
                      stroke={activePalette.baselineStroke}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="communityDoseUg"
                      name="Community Avg Dose (µg/day)"
                      stroke="url(#crazyCommunityStroke)"
                      strokeWidth={2.5}
                      fill="url(#crazyCommunityFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="personalDoseUg"
                      name="Your Daily Dose (µg/day)"
                      stroke="url(#crazyPersonalStroke)"
                      strokeWidth={3.5}
                      fill="url(#crazyPersonalFill)"
                      activeDot={{
                        r: 6,
                        fill: activePalette.personalStart,
                        stroke: '#080B10',
                        strokeWidth: 2,
                      }}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 2. Recharts 24-Hour & 7-Day Pollution Trajectory Chart */}
      <section
        aria-labelledby="analytics-trend-heading"
        className="rounded-2xl border border-white/[0.09] bg-[#111720] p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="analytics-trend-heading"
              className="text-lg font-bold text-white"
            >
              Pollution Trajectory &amp; Dispersion Analytics
            </h2>
            <p className="mt-0.5 text-xs text-[#92A0B2]">
              {range === '24h'
                ? 'Next 24 hours Open-Meteo hourly forecast curve'
                : 'Past 3 days + next 4 days daily average AQI & PM2.5'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Trend time horizon"
              className="inline-flex rounded-xl border border-white/[0.09] bg-[#080B10] p-1"
            >
              <button
                type="button"
                aria-pressed={range === '24h'}
                onClick={() => {
                  triggerHaptic('light');
                  setRange('24h');
                }}
                className={`min-h-[32px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  range === '24h'
                    ? 'bg-[#18222D] text-[#42E8FF]'
                    : 'text-[#92A0B2] hover:text-white'
                }`}
              >
                24-Hour
              </button>
              <button
                type="button"
                aria-pressed={range === '7d'}
                disabled={!snapshot.daily || snapshot.daily.length === 0}
                onClick={() => {
                  triggerHaptic('light');
                  setRange('7d');
                }}
                className={`min-h-[32px] rounded-lg px-3 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
                  range === '7d'
                    ? 'bg-[#18222D] text-[#42E8FF]'
                    : 'text-[#92A0B2] hover:text-white'
                }`}
              >
                7-Day Trend
              </button>
            </div>

            <button
              type="button"
              aria-pressed={showTrajTable}
              onClick={() => {
                triggerHaptic('light');
                setShowTrajTable((prev) => !prev);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#18222D] px-3 text-xs font-semibold text-white transition-colors hover:border-[#42E8FF]/40 cursor-pointer"
            >
              {showTrajTable ? (
                <>
                  <BarChart3 className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                  <span>Chart View</span>
                </>
              ) : (
                <>
                  <Table2 className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                  <span>Data Table</span>
                </>
              )}
            </button>
          </div>
        </div>

        {showTrajTable ? (
          <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0B0F16] text-[#92A0B2]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Period</th>
                  <th className="px-4 py-3 font-semibold">
                    {scale === 'india' ? 'India NAQI' : 'US AQI'}
                  </th>
                  <th className="px-4 py-3 font-semibold">PM2.5 (µg/m³)</th>
                  <th className="px-4 py-3 font-semibold">PM10 (µg/m³)</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                {series.map((row, idx) => {
                  const info = classifyAqi(row.aqi, scale, paletteMode);
                  return (
                    <tr key={`${row.label}-${idx}`} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 text-white">{row.label}</td>
                      <td
                        className="px-4 py-2.5 font-bold"
                        style={{ color: info.accentHex }}
                      >
                        {row.aqi}
                      </td>
                      <td className="px-4 py-2.5 text-[#92A0B2]">{row.pm25}</td>
                      <td className="px-4 py-2.5 text-[#92A0B2]">{row.pm10}</td>
                      <td className="px-4 py-2.5 font-sans text-white">
                        {info.label}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="crazyTrajFill" x1="0" y1="0" x2="1" y2="1">
                    <stop
                      offset="0%"
                      stopColor={activePalette.trajStart}
                      stopOpacity={0.48}
                    />
                    <stop
                      offset="100%"
                      stopColor={activePalette.trajEnd}
                      stopOpacity={0.03}
                    />
                  </linearGradient>
                  <linearGradient id="crazyTrajStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={activePalette.trajStart} />
                    <stop offset="100%" stopColor={activePalette.trajEnd} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="4 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#92A0B2"
                  tick={{ fill: '#92A0B2', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  interval={range === '7d' ? 0 : 2}
                  tickLine={false}
                />
                <YAxis
                  stroke="#92A0B2"
                  tick={{ fill: '#92A0B2', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080B10',
                    borderColor: `${activePalette.trajEnd}66`,
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name={scale === 'india' ? 'India NAQI' : 'US AQI'}
                  stroke="url(#crazyTrajStroke)"
                  strokeWidth={3}
                  fill="url(#crazyTrajFill)"
                  activeDot={{
                    r: 6,
                    fill: activePalette.trajEnd,
                    stroke: '#080B10',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 3. PM2.5 vs PM10 Ratio + Weather Correlation Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">
              PM2.5 / PM10 Particulate Signature
            </h3>
            <span
              className="font-mono text-xs font-bold tabular-nums"
              style={{ color: activePalette.personalStroke }}
            >
              {ratioPm25ToPm10}% fine combustion fraction
            </span>
          </div>
          <p className="mt-1 text-xs text-[#92A0B2]">
            Higher PM2.5 share signals smoke, vehicle exhaust, or winter thermal
            inversion; higher coarse PM10 points to road or construction dust.
          </p>
          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#18222D]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(8, ratioPm25ToPm10)}%`,
                background: `linear-gradient(90deg, ${activePalette.personalStart}, ${activePalette.personalEnd})`,
              }}
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-[11px] text-[#92A0B2] tabular-nums">
            <span>PM2.5: {snapshot.pollutants.pm25} µg/m³</span>
            <span>PM10: {snapshot.pollutants.pm10} µg/m³</span>
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Wind className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-white">
              Weather Dispersion Correlation
            </h3>
          </div>
          {snapshot.weather ? (
            <div className="mt-3 grid grid-cols-3 gap-2 font-mono tabular-nums">
              <div className="rounded-xl border border-white/[0.07] bg-[#0B0F16] p-3">
                <span className="block text-[10px] text-[#92A0B2]">Temp</span>
                <span className="mt-1 block text-base font-bold text-white">
                  {snapshot.weather.temperatureC}°C
                </span>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0B0F16] p-3">
                <span className="block text-[10px] text-[#92A0B2]">Wind</span>
                <span className="mt-1 block text-base font-bold text-[#42E8FF]">
                  {snapshot.weather.windSpeedKmh} km/h
                </span>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0B0F16] p-3">
                <span className="block text-[10px] text-[#92A0B2]">Humidity</span>
                <span className="mt-1 block text-base font-bold text-white">
                  {snapshot.weather.humidityPct}%
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#92A0B2]">
              Live weather telemetry unavailable for this baseline snapshot.
            </p>
          )}
          <p className="mt-2.5 text-[11px] text-[#92A0B2]">
            {snapshot.weather && snapshot.weather.windSpeedKmh < 8
              ? 'Calm wind (<8 km/h) traps surface exhaust close to breathing height.'
              : 'Active surface breeze aids horizontal dilution of urban plumes.'}
          </p>
        </section>
      </div>

      {/* 4. Pollutant Breakdown Grid */}
      <section aria-labelledby="pollutant-breakdown-heading">
        <div className="mb-3 flex items-center justify-between">
          <h3
            id="pollutant-breakdown-heading"
            className="text-sm font-bold text-white"
          >
            Live Pollutant Composition
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#92A0B2]">
            <Sparkles className="h-3 w-3 text-[#42E8FF]" aria-hidden="true" />
            <span>
              {paletteMode === 'colorblind'
                ? 'Colorblind-safe palette active'
                : 'Modern 6-tier dark palette'}
            </span>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pollutantCards.map((item) => {
            const pct = Math.min(100, Math.round((item.value / item.limit) * 100));
            const barColor =
              paletteMode === 'colorblind'
                ? pct <= 60
                  ? '#2DD4BF'
                  : pct <= 100
                    ? '#FACC15'
                    : '#E879F9'
                : pct <= 60
                  ? '#34D399'
                  : pct <= 100
                    ? '#FBBF24'
                    : '#F87171';
            return (
              <article
                key={item.code}
                className="rounded-xl border border-white/[0.08] bg-[#111720] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-white">
                      {item.code}
                    </span>
                    <span className="ml-2 text-xs text-[#92A0B2]">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {item.value}
                    <span className="ml-1 text-[10px] font-normal text-[#92A0B2]">
                      {item.unit}
                    </span>
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(6, pct)}%`, backgroundColor: barColor }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#92A0B2]">{item.desc}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
