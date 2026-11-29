import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Cloud,
  Droplets,
  Leaf,
  MapPin,
  OctagonAlert,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wind,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  assessWinterSmogRisk,
  calculateCigaretteEquivalents,
  classifyAqi,
  findSafeVentilationWindows,
  getAqiGradientCss,
  type AqiIconName,
} from '../domain/aqi';
import { triggerHaptic } from '../domain/haptics';
import type { AirQualitySnapshot, AqiScale, PaletteMode } from '../domain/types';

interface AtmosHeroProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  paletteMode?: PaletteMode;
  projectedIndoorPm25: number;
  committedCount: number;
  isLoading: boolean;
  onAskCopilot: (prompt: string) => void;
  onOpenMap: () => void;
  onOpenRoutes: () => void;
}

function renderAqiIcon(iconName: AqiIconName) {
  switch (iconName) {
    case 'leaf':
      return <Leaf className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'cloud':
      return <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'mask':
      return <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <OctagonAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

/**
 * Immersive ATMOS Hero with animated glowing AQI circular gauge,
 * Apple Weather continuous 6px gradient pill bar, distinct colorblind-safe
 * icons, breathing ambient atmospheric particles, indoor shield preview,
 * live weather telemetry, and immediate safety recommendation.
 */
export function AtmosHero({
  snapshot,
  scale,
  paletteMode = 'standard',
  projectedIndoorPm25,
  committedCount,
  isLoading,
  onAskCopilot,
  onOpenMap,
  onOpenRoutes,
}: AtmosHeroProps) {
  const [indoorPreview, setIndoorPreview] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;
  const displayPm25 = indoorPreview ? projectedIndoorPm25 : snapshot.pollutants.pm25;
  const displayAqi = indoorPreview
    ? Math.max(12, Math.round(activeAqi * (projectedIndoorPm25 / Math.max(snapshot.pollutants.pm25, 1))))
    : activeAqi;

  const classification = useMemo(
    () => classifyAqi(displayAqi, scale, paletteMode),
    [displayAqi, scale, paletteMode],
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
  const gradientPositionPct = Math.min(98, Math.max(2, (displayAqi / 400) * 100));

  // Subtle floating atmospheric particles calibrated to live PM2.5 density
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const width = 960;
    const height = 420;
    canvas.width = width;
    canvas.height = height;

    const count = Math.min(75, Math.max(14, Math.round(displayPm25 * 0.42)));
    const particles = Array.from({ length: count }, (_, i) => {
      const s = (i + 1) * 7919;
      return {
        x: ((s * 17) % 1000) / 1000 * width,
        y: ((s * 31) % 1000) / 1000 * height,
        r: 1 + ((i * 13) % 18) / 10,
        vx: 0.14 + (((s * 43) % 100) / 100) * 0.25,
        vy: (((s * 29) % 100) / 100 - 0.5) * 0.16,
        alpha: 0.14 + (((s * 59) % 100) / 100) * 0.28,
      };
    });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = classification.accentHex;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (prefersReduced) {
      draw();
      return;
    }

    let rafId = 0;
    const step = () => {
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x > width + 8) p.x = -8;
        if (p.y > height + 8) p.y = -8;
        if (p.y < -8) p.y = height + 8;
      }
      draw();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [displayPm25, classification.accentHex]);

  // SVG circular gauge geometry
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const normalizedProgress = Math.min(1, Math.max(0.06, displayAqi / 400));
  const strokeOffset = circumference * (1 - normalizedProgress);

  const formattedUpdated = useMemo(() => {
    try {
      const d = new Date(snapshot.timestamp);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    } catch {
      // Fallback
    }
    return 'Just now';
  }, [snapshot.timestamp]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      aria-labelledby="atmos-hero-heading"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0F172A] p-6 sm:p-8"
    >
      {/* Subtle 10% opacity ambient AQI glow behind the hero gauge */}
      <div
        aria-hidden="true"
        className="atmos-breathe pointer-events-none absolute -top-20 -left-16 h-80 w-80 rounded-full blur-[110px]"
        style={{ backgroundColor: `${classification.accentHex}1A` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-[#42E8FF]/10 blur-[110px]"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Animated Circular AQI Ring Gauge (5 cols) */}
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <div className="relative flex h-[232px] w-[232px] items-center justify-center">
            <svg
              viewBox="0 0 220 220"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${displayAqi} ${scale === 'india' ? 'India NAQI' : 'US AQI'}, ${classification.label}`}
            >
              <defs>
                <linearGradient id="atmos-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={classification.accentHex} />
                  <stop offset="100%" stopColor="#42E8FF" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="12"
              />
              <motion.circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#atmos-ring-grad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  filter: `drop-shadow(0 0 12px ${classification.accentHex}66)`,
                }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-[11px] font-medium tracking-wider text-[#92A0B2]">
                {indoorPreview
                  ? 'INDOOR SHIELD'
                  : scale === 'india'
                    ? 'INDIA NAQI'
                    : 'US EPA AQI'}
              </span>
              <motion.p
                key={displayAqi}
                initial={{ opacity: 0.5, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                data-testid="active-aqi-value"
                className="mt-0.5 font-mono text-6xl font-bold tracking-tight text-white tabular-nums"
              >
                {displayAqi}
              </motion.p>
              <span
                className="mt-1 inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-wide"
                style={{ color: classification.accentHex }}
              >
                {renderAqiIcon(classification.iconName)}
                <span>{classification.label.toUpperCase()}</span>
              </span>
            </div>
          </div>

          {/* Apple Weather Continuous 6px Linear Gradient Pill Bar */}
          <div className="mt-4 w-full max-w-[270px]">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#92A0B2]">
              <span>0 · GOOD</span>
              <span>
                {paletteMode === 'colorblind' ? 'CB-SAFE SPECTRUM' : '6-TIER AQI SCALE'}
              </span>
              <span>301+ · HAZARD</span>
            </div>
            <div
              role="meter"
              aria-label={`Air Quality Index position: ${displayAqi} (${classification.label})`}
              aria-valuemin={0}
              aria-valuemax={400}
              aria-valuenow={displayAqi}
              className="relative h-[6px] w-full rounded-full"
              style={{ background: getAqiGradientCss(paletteMode) }}
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ left: `${gradientPositionPct}%` }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#080B10] bg-white"
                style={{
                  boxShadow: `0 0 12px ${classification.accentHex}, 0 0 4px #ffffff`,
                }}
              />
            </div>
          </div>

          {/* Interactive Outdoor vs Protected Indoor Lens Switcher */}
          <div
            role="group"
            aria-label="Hero air reading mode"
            className="mt-4 inline-flex items-center rounded-xl border border-white/[0.09] bg-[#080B10]/80 p-1"
          >
            <button
              type="button"
              aria-pressed={!indoorPreview}
              onClick={() => {
                triggerHaptic('light');
                setIndoorPreview(false);
              }}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                !indoorPreview
                  ? 'bg-[#18222D] text-white'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              Outdoor Live
            </button>
            <button
              type="button"
              aria-pressed={indoorPreview}
              onClick={() => {
                triggerHaptic('soft');
                setIndoorPreview(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                indoorPreview
                  ? 'bg-[#42E8FF]/15 text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Indoor Shield ({committedCount})</span>
            </button>
          </div>
        </div>

        {/* Right: Location, Safety Verdict, Weather & Immediate Intelligence (7 cols) */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#92A0B2]">
              <MapPin className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
              <span className="font-semibold text-white">
                {snapshot.location.name}
                {snapshot.location.country ? `, ${snapshot.location.country}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {snapshot.source === 'live-open-meteo'
                  ? 'Open-Meteo live feed'
                  : 'Baseline profile'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isLoading ? 'Updating...' : `Updated ${formattedUpdated}`}
              </span>
            </div>

            <div
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold"
              style={{
                color: classification.accentHex,
                borderColor: `${classification.accentHex}55`,
                backgroundColor: `${classification.accentHex}1A`,
              }}
            >
              {renderAqiIcon(classification.iconName)}
              <span>OUTDOOR ACTIVITY: {classification.outdoorVerdict}</span>
            </div>
          </div>

          <div>
            <h1
              id="atmos-hero-heading"
              className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
            >
              {classification.shortGuidance}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#92A0B2]">
              {smogRisk.dominantDriver}. Cleanest airing window today:{' '}
              <strong className="font-mono font-semibold text-[#42E8FF] tabular-nums">
                {ventilation.startLabel}–{ventilation.endLabel}
              </strong>{' '}
              (avg PM2.5 {ventilation.averagePm25} µg/m³). Ambient exposure equals{' '}
              <span className="font-mono text-white tabular-nums">
                ~{cigaretteEq} cigarettes/day
              </span>
              .
            </p>
          </div>

          {/* Key Pollutant & Live Weather Telemetry Strip */}
          <div className="grid grid-cols-2 gap-3 border-y border-white/[0.08] py-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium text-[#92A0B2]">PM2.5</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {displayPm25}
                <span className="ml-1 text-[11px] font-normal text-[#92A0B2]">
                  µg/m³
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#92A0B2]">PM10</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {snapshot.pollutants.pm10}
                <span className="ml-1 text-[11px] font-normal text-[#92A0B2]">
                  µg/m³
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#92A0B2]">NO₂ / O₃</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {snapshot.pollutants.no2}
                <span className="mx-1 text-[#92A0B2]">/</span>
                {snapshot.pollutants.o3}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#92A0B2]">Atmosphere</p>
              {snapshot.weather ? (
                <div className="mt-0.5 flex items-center gap-2 font-mono text-sm font-semibold text-white tabular-nums">
                  <span className="inline-flex items-center gap-0.5">
                    <Thermometer className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                    {snapshot.weather.temperatureC}°
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[#92A0B2]">
                    <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                    {snapshot.weather.windSpeedKmh}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[#92A0B2]">
                    <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                    {snapshot.weather.humidityPct}%
                  </span>
                </div>
              ) : (
                <p className="mt-0.5 text-xs text-[#92A0B2]">Telemetry syncing</p>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                triggerHaptic('soft');
                onAskCopilot('Is it safe to go running outside right now?');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#42E8FF] px-4 py-2.5 text-xs font-bold text-[#080B10] transition-colors hover:bg-[#74EEFF] whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Ask ATMOS AI Analyst</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                triggerHaptic('light');
                onOpenMap();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#18222D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#42E8FF]/45 whitespace-nowrap cursor-pointer"
            >
              <span>Inspect Live Map</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                triggerHaptic('light');
                onOpenRoutes();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-transparent px-4 py-2.5 text-xs font-semibold text-[#92A0B2] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <span>Find Cleaner Route</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
