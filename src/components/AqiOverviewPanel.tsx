import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Table2,
  BarChart3,
  Wind,
} from 'lucide-react';
import {
  assessWinterSmogRisk,
  calculateCigaretteEquivalents,
  classifyAqi,
  findSafeVentilationWindows,
} from '../domain/aqi';
import type { AirQualitySnapshot, AqiScale, AqiSeverity } from '../domain/types';

interface AqiOverviewPanelProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  isLoading: boolean;
  error: string | null;
  onNavigateToRoutines: () => void;
  onGeneratePlan: () => void;
}

const SEVERITY_SURFACE: Record<
  AqiSeverity,
  { container: string; accentText: string; barHex: string }
> = {
  good: {
    container: 'bg-[#0F2A22] border-emerald-400/35',
    accentText: 'text-emerald-300',
    barHex: '#34D399',
  },
  moderate: {
    container: 'bg-[#2B2412] border-amber-400/35',
    accentText: 'text-amber-300',
    barHex: '#FBBF24',
  },
  poor: {
    container: 'bg-[#361F14] border-orange-400/40',
    accentText: 'text-orange-300',
    barHex: '#FB923C',
  },
  'very-poor': {
    container: 'bg-[#45181C] border-rose-400/45',
    accentText: 'text-rose-200',
    barHex: '#F87171',
  },
  severe: {
    container: 'bg-[#4A141D] border-rose-400/55',
    accentText: 'text-rose-200',
    barHex: '#FB7185',
  },
};

export function AqiOverviewPanel({
  snapshot,
  scale,
  isLoading,
  error,
  onNavigateToRoutines,
  onGeneratePlan,
}: AqiOverviewPanelProps) {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [focusedHourIdx, setFocusedHourIdx] = useState<number>(14);

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;
  const classification = useMemo(
    () => classifyAqi(activeAqi, scale),
    [activeAqi, scale],
  );
  const ventilation = useMemo(
    () => findSafeVentilationWindows(snapshot.hourly, scale),
    [snapshot.hourly, scale],
  );
  const smogRisk = useMemo(
    () => assessWinterSmogRisk(snapshot.pollutants),
    [snapshot.pollutants],
  );
  const cigaretteEq = useMemo(
    () => calculateCigaretteEquivalents(snapshot.pollutants.pm25),
    [snapshot.pollutants.pm25],
  );

  const surface = SEVERITY_SURFACE[classification.severity];
  const safeFocusedIdx = Math.min(
    Math.max(0, focusedHourIdx),
    Math.max(0, snapshot.hourly.length - 1),
  );
  const focusedPoint = snapshot.hourly[safeFocusedIdx];
  const maxChartAqi = Math.max(
    150,
    ...snapshot.hourly.map((h) => (scale === 'india' ? h.indiaAqi : h.usAqi)),
  );

  const pollutantRows = useMemo(
    () => [
      {
        code: 'PM2.5',
        name: 'Fine particulates',
        value: snapshot.pollutants.pm25,
        unit: 'µg/m³',
        whoLimit: 15,
      },
      {
        code: 'PM10',
        name: 'Coarse dust & soot',
        value: snapshot.pollutants.pm10,
        unit: 'µg/m³',
        whoLimit: 45,
      },
      {
        code: 'NO₂',
        name: 'Traffic nitrogen dioxide',
        value: snapshot.pollutants.no2,
        unit: 'µg/m³',
        whoLimit: 25,
      },
      {
        code: 'O₃',
        name: 'Ground-level ozone',
        value: snapshot.pollutants.o3,
        unit: 'µg/m³',
        whoLimit: 100,
      },
      {
        code: 'SO₂',
        name: 'Sulfur dioxide',
        value: snapshot.pollutants.so2,
        unit: 'µg/m³',
        whoLimit: 40,
      },
      {
        code: 'CO',
        name: 'Carbon monoxide',
        value: snapshot.pollutants.co,
        unit: 'µg/m³',
        whoLimit: 4000,
      },
    ],
    [snapshot.pollutants],
  );

  return (
    <div className="flex flex-col gap-8">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-400/40 bg-amber-950/40 px-4 py-3 text-sm text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      )}

      {/* Hero Split: Dominant AQI Status + Safe Ventilation & Exposure Context */}
      <section
        aria-labelledby="aqi-hero-heading"
        aria-live="polite"
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
      >
        {/* Primary Focal Anchor (7 columns) */}
        <div
          className={`flex flex-col justify-between rounded-xl border p-6 sm:p-8 lg:col-span-7 ${surface.container}`}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6E6E0]">
              <span className="font-medium text-[#F2F7F5]">
                {snapshot.location.name}
                {snapshot.location.country
                  ? `, ${snapshot.location.country}`
                  : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {scale === 'india' ? 'India CPCB NAQI' : 'US EPA AQI'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {snapshot.source === 'live-open-meteo'
                  ? 'Live Open-Meteo telemetry'
                  : 'Winter smog baseline profile'}
              </span>
              {isLoading && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Syncing...</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <p
                data-testid="active-aqi-value"
                className="font-mono text-5xl font-semibold tracking-tight text-white tabular-nums sm:text-6xl"
              >
                {activeAqi}
              </p>
              <div className="flex items-center gap-2">
                {classification.severity === 'good' ? (
                  <CheckCircle2
                    className={`h-6 w-6 shrink-0 ${surface.accentText}`}
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldAlert
                    className={`h-6 w-6 shrink-0 ${surface.accentText}`}
                    aria-hidden="true"
                  />
                )}
                <h1
                  id="aqi-hero-heading"
                  className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
                >
                  {classification.label}
                </h1>
              </div>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-[#E6F0EC] sm:text-base">
              {classification.shortGuidance}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[#D6E6E0]">
                Mask &amp; Respiratory Protection
              </p>
              <p className="mt-1 text-sm text-white">
                {classification.maskGuidance}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#D6E6E0]">
                Outdoor &amp; School Guidance
              </p>
              <p className="mt-1 text-sm text-white">
                {classification.outdoorGuidance}
              </p>
            </div>
          </div>
        </div>

        {/* Right Companion Panel: Safe Ventilation Window & Winter Smog Profile (5 columns) */}
        <div className="flex flex-col justify-between rounded-xl border border-emerald-200/12 bg-[#0E1F1C] p-6 sm:p-8 lg:col-span-5">
          <div className="flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#F2F7F5]">
                  Safe Ventilation Window
                </h2>
                <Wind
                  className="h-4 w-4 text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
                {ventilation.startLabel} – {ventilation.endLabel}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A3BEB5]">
                {ventilation.recommendation}
              </p>
              <p className="mt-2 text-xs text-[#8AA89E] tabular-nums">
                Peak smog hour: {ventilation.peakHourLabel} (AQI{' '}
                {ventilation.peakAqi})
              </p>
            </div>

            <div className="border-t border-emerald-200/10 pt-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#8AA89E]">
                <span className="font-medium text-[#F2F7F5]">
                  Winter Inversion Assessment · {smogRisk.riskLevel} Risk
                </span>
                <span className="font-mono tabular-nums">
                  ~{cigaretteEq} cig/day eq.
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#D6E6E0]">
                {smogRisk.dominantDriver}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A3BEB5]">
                {smogRisk.explanation}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-emerald-200/10 pt-5">
            <button
              type="button"
              onClick={onNavigateToRoutines}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-4 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/20 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Simulate Routine Impact</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onGeneratePlan}
              className="min-h-[42px] text-xs font-medium text-[#A3BEB5] underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Build GenAI Action Plan
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 6-Pollutant Telemetry Grid */}
      <section aria-labelledby="pollutants-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="pollutants-heading"
            className="text-lg font-semibold text-[#F2F7F5]"
          >
            Pollutant Breakdown
          </h2>
          <p className="text-xs text-[#8AA89E]">
            Compared against WHO 24-hour air quality guideline thresholds
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {pollutantRows.map((item) => {
            const ratio = Math.round((item.value / item.whoLimit) * 10) / 10;
            const exceeds = item.value > item.whoLimit;
            return (
              <div
                key={item.code}
                className="flex flex-col justify-between rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-4"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-emerald-300">
                    {item.code}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8AA89E]">{item.name}</p>
                </div>
                <div className="mt-4">
                  <p className="font-mono text-2xl font-semibold text-[#F2F7F5] tabular-nums">
                    {item.value}
                    <span className="ml-1 text-xs font-normal text-[#8AA89E]">
                      {item.unit}
                    </span>
                  </p>
                  <p
                    className={`mt-1 text-xs tabular-nums ${
                      exceeds ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {exceeds ? `${ratio}× WHO limit` : 'Within WHO limit'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 24-Hour Smog Forecast with Accessible Data Table Toggle */}
      <section
        aria-labelledby="forecast-heading"
        className="rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="forecast-heading"
              className="text-lg font-semibold text-[#F2F7F5]"
            >
              24-Hour Smog &amp; Ventilation Curve
            </h2>
            <p className="mt-0.5 text-xs text-[#A3BEB5]">
              Select any hour to inspect PM2.5 and AQI, or switch to the
              accessible data table.
            </p>
          </div>

          <div
            role="group"
            aria-label="Forecast display format"
            className="inline-flex items-center self-start rounded-lg border border-emerald-200/15 bg-[#081412] p-1"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'chart'}
              onClick={() => setViewMode('chart')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'chart'
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'text-[#A3BEB5] hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chart</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'text-[#A3BEB5] hover:text-white'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Data Table</span>
            </button>
          </div>
        </div>

        {viewMode === 'chart' ? (
          <div className="mt-6">
            {focusedPoint && (
              <div
                aria-live="polite"
                className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#D6E6E0] tabular-nums"
              >
                <span className="font-mono font-semibold text-white">
                  {focusedPoint.hourLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {scale === 'india' ? 'India NAQI' : 'US AQI'}:{' '}
                  <strong className="font-mono text-white">
                    {scale === 'india'
                      ? focusedPoint.indiaAqi
                      : focusedPoint.usAqi}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  PM2.5:{' '}
                  <strong className="font-mono text-white">
                    {focusedPoint.pm25} µg/m³
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {
                    classifyAqi(
                      scale === 'india'
                        ? focusedPoint.indiaAqi
                        : focusedPoint.usAqi,
                      scale,
                    ).label
                  }
                </span>
              </div>
            )}

            <div className="overflow-x-auto pb-2">
              <div
                role="list"
                aria-label="Hourly air quality bars"
                className="grid min-w-[640px] grid-cols-24 items-end gap-1.5 pt-2"
                style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}
              >
                {snapshot.hourly.slice(0, 24).map((point, index) => {
                  const val = scale === 'india' ? point.indiaAqi : point.usAqi;
                  const heightPct = Math.max(
                    10,
                    Math.round((val / maxChartAqi) * 100),
                  );
                  const sev = classifyAqi(val, scale);
                  const isSelected = index === safeFocusedIdx;
                  const isSafeHour =
                    point.hourLabel === ventilation.startLabel ||
                    point.hourLabel === ventilation.endLabel;

                  return (
                    <button
                      key={point.time}
                      type="button"
                      role="listitem"
                      aria-label={`${point.hourLabel}: AQI ${val}, PM2.5 ${point.pm25} micrograms per cubic meter, ${sev.label}`}
                      aria-pressed={isSelected}
                      onClick={() => setFocusedHourIdx(index)}
                      onFocus={() => setFocusedHourIdx(index)}
                      className="group flex flex-col items-center gap-2 focus:outline-none cursor-pointer"
                    >
                      <div className="flex h-36 w-full items-end rounded-t bg-[#081412]/80 px-0.5 pt-1">
                        <span
                          className={`block w-full rounded-t transition-opacity ${
                            isSelected
                              ? 'opacity-100 ring-2 ring-white/80'
                              : 'opacity-80 group-hover:opacity-100'
                          }`}
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: isSafeHour
                              ? '#34D399'
                              : SEVERITY_SURFACE[sev.severity].barHex,
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected
                            ? 'font-semibold text-white'
                            : 'text-[#8AA89E]'
                        }`}
                      >
                        {index % 3 === 0 ? point.hourLabel.slice(0, 2) : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 max-h-80 overflow-y-auto rounded-lg border border-emerald-200/10">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                24-hour forecast of air quality index and PM2.5 concentrations
                for {snapshot.location.name}
              </caption>
              <thead className="sticky top-0 bg-[#132925] text-xs font-semibold text-[#D6E6E0]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Hour
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    {scale === 'india' ? 'India NAQI' : 'US AQI'}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    PM2.5 (µg/m³)
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Category
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-200/10 text-xs">
                {snapshot.hourly.slice(0, 24).map((pt) => {
                  const val = scale === 'india' ? pt.indiaAqi : pt.usAqi;
                  const sev = classifyAqi(val, scale);
                  return (
                    <tr key={pt.time} className="hover:bg-emerald-400/5">
                      <td className="px-4 py-2 font-mono text-[#F2F7F5] tabular-nums">
                        {pt.hourLabel}
                      </td>
                      <td className="px-4 py-2 text-right font-mono font-medium text-white tabular-nums">
                        {val}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[#D6E6E0] tabular-nums">
                        {pt.pm25}
                      </td>
                      <td className="px-4 py-2 text-[#A3BEB5]">{sev.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
