import { useMemo } from 'react';
import { Clock3, Sparkles, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { classifyAqi, findSafeVentilationWindows } from '../domain/aqi';
import type {
  AirQualitySnapshot,
  AqiScale,
  HourlyForecastPoint,
  PaletteMode,
} from '../domain/types';

interface ForecastTimelineProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  paletteMode?: PaletteMode;
  compact?: boolean;
}

function getHourActivityTip(aqi: number, scale: AqiScale): string {
  const verdict = classifyAqi(aqi, scale).outdoorVerdict;
  if (verdict === 'RECOMMENDED') return 'Run / Bike / Air home';
  if (verdict === 'CAUTION') return 'Short walk / Mask';
  return 'Stay indoors / HEPA';
}

/**
 * NEXT 24 HOURS predictive timeline displaying hourly AQI cards,
 * condition severity, recommended outdoor activity, spike callout,
 * and optimal outdoor window.
 */
export function ForecastTimeline({
  snapshot,
  scale,
  paletteMode = 'standard',
  compact = false,
}: ForecastTimelineProps) {
  const ventilation = useMemo(
    () => findSafeVentilationWindows(snapshot.hourly, scale),
    [snapshot.hourly, scale],
  );

  const visibleHours = useMemo<HourlyForecastPoint[]>(() => {
    if (compact) {
      return snapshot.hourly.slice(0, 12);
    }
    return snapshot.hourly.slice(0, 24);
  }, [snapshot.hourly, compact]);

  const getAqi = (pt: HourlyForecastPoint) =>
    scale === 'india' ? pt.indiaAqi : pt.usAqi;

  return (
    <section
      aria-labelledby="forecast-timeline-heading"
      className="rounded-2xl border border-white/[0.09] bg-[#111720] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-[#42E8FF]">
            NEXT 24 HOURS
          </p>
          <h2
            id="forecast-timeline-heading"
            className="mt-1 text-lg font-bold text-white"
          >
            Hourly Air-Quality Forecast &amp; Activity Windows
          </h2>
          <p className="mt-0.5 text-xs text-[#92A0B2]">
            {snapshot.source === 'live-open-meteo'
              ? 'Forecast sourced from Open-Meteo atmospheric dispersion model.'
              : 'Offline baseline diurnal curve (sync live telemetry when online).'}
          </p>
        </div>

        {/* Optimal Window & Spike Callouts */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2 rounded-xl border border-[#35D49A]/30 bg-[#35D49A]/10 px-3 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#35D49A]" aria-hidden="true" />
            <span className="text-[#92A0B2]">Best Window:</span>
            <span className="font-mono font-bold text-white tabular-nums">
              {ventilation.startLabel}–{ventilation.endLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#FF5364]/30 bg-[#FF5364]/10 px-3 py-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-[#FF5364]" aria-hidden="true" />
            <span className="text-[#92A0B2]">Spike Peak:</span>
            <span className="font-mono font-bold text-white tabular-nums">
              {ventilation.peakHourLabel} ({ventilation.peakAqi})
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal Scrollable Cards */}
      <div
        role="region"
        aria-label="Hourly air quality forecast strip"
        tabIndex={0}
        className="mt-5 flex gap-3 overflow-x-auto pb-2"
      >
        {visibleHours.map((pt, idx) => {
          const aqi = getAqi(pt);
          const info = classifyAqi(aqi, scale, paletteMode);
          const isBest =
            pt.hourLabel === ventilation.startLabel ||
            pt.hourLabel === ventilation.endLabel;
          const isPeak = pt.hourLabel === ventilation.peakHourLabel;

          return (
            <motion.article
              key={`${pt.time}-${idx}`}
              whileHover={{ y: -3 }}
              className={`flex w-[144px] shrink-0 flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                isBest
                  ? 'border-[#35D49A]/45 bg-[#18222D]'
                  : isPeak
                    ? 'border-[#FF5364]/45 bg-[#18222D]'
                    : 'border-white/[0.08] bg-[#0B0F16]/75 hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-white tabular-nums">
                  <Clock3 className="h-3 w-3 text-[#92A0B2]" aria-hidden="true" />
                  {pt.hourLabel}
                </span>
                {isBest && (
                  <span className="font-mono text-[10px] font-bold text-[#35D49A]">
                    BEST
                  </span>
                )}
                {!isBest && isPeak && (
                  <span className="font-mono text-[10px] font-bold text-[#FF5364]">
                    PEAK
                  </span>
                )}
              </div>

              <div className="my-3">
                <p
                  className="font-mono text-2xl font-bold tabular-nums"
                  style={{ color: info.accentHex }}
                >
                  {aqi}
                </p>
                <p className="text-[11px] font-semibold text-white">
                  {info.label}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[#92A0B2] tabular-nums">
                  PM2.5 {pt.pm25} µg/m³
                </p>
              </div>

              <div className="border-t border-white/[0.08] pt-2">
                <p className="text-[11px] leading-snug text-[#92A0B2]">
                  {getHourActivityTip(aqi, scale)}
                </p>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
