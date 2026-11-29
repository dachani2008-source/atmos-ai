import { useMemo } from 'react';
import {
  Activity,
  Baby,
  Bike,
  HeartPulse,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  classifyAqi,
  findSafeVentilationWindows,
  getAqiGradientCss,
} from '../domain/aqi';
import type {
  AirQualitySnapshot,
  AqiScale,
  HouseholdProfile,
  PaletteMode,
} from '../domain/types';

interface SmartHealthCardsProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  paletteMode?: PaletteMode;
  profile: HouseholdProfile;
  onAskCopilot: (prompt: string) => void;
}

interface HealthCardItem {
  id: string;
  title: string;
  status: string;
  detail: string;
  accentHex: string;
  icon: typeof Activity;
  prompt: string;
}

/**
 * Context-aware health & protection guidance cards driven strictly by live
 * pollutant readings, safe ventilation window math, and household profile.
 */
export function SmartHealthCards({
  snapshot,
  scale,
  paletteMode = 'standard',
  profile,
  onAskCopilot,
}: SmartHealthCardsProps) {
  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;
  const classification = useMemo(
    () => classifyAqi(activeAqi, scale, paletteMode),
    [activeAqi, scale, paletteMode],
  );
  const ventilation = useMemo(
    () => findSafeVentilationWindows(snapshot.hourly, scale),
    [snapshot.hourly, scale],
  );

  const hasAsthma = profile.sensitiveGroups.includes('asthma');
  const hasChildrenOrElderly =
    profile.sensitiveGroups.includes('children') ||
    profile.sensitiveGroups.includes('elderly');

  const cards = useMemo<HealthCardItem[]>(() => {
    const pm25 = snapshot.pollutants.pm25;
    const no2 = snapshot.pollutants.no2;

    const exerciseStatus =
      classification.outdoorVerdict === 'RECOMMENDED'
        ? 'Safe outdoors'
        : classification.outdoorVerdict === 'CAUTION'
          ? 'Keep low intensity'
          : 'Move indoors';

    const exerciseDetail =
      classification.outdoorVerdict === 'RECOMMENDED'
        ? `Great window for running or cycling. Prefer green corridors between ${ventilation.startLabel} and ${ventilation.endLabel}.`
        : classification.outdoorVerdict === 'CAUTION'
          ? `Fine particles at ${pm25} µg/m³ increase deep-lung deposition during heavy breathing. Limit outdoor runs under 25 min.`
          : `Avoid outdoor cardio today (peak AQI ${ventilation.peakAqi} near ${ventilation.peakHourLabel}). Shift workouts to filtered indoor spaces.`;

    const maskStatus =
      activeAqi <= 50
        ? 'Not needed'
        : activeAqi <= 100
          ? 'Optional in traffic'
          : 'N95 / FFP2 advised';

    const ventStatus = ventilation.isSafeToOpenWindows
      ? `Air ${ventilation.startLabel}–${ventilation.endLabel}`
      : 'Keep windows sealed';

    const vulnerableStatus =
      activeAqi <= 50
        ? 'Normal routine'
        : activeAqi <= 100
          ? 'Watch busy roads'
          : 'Limit outdoor play';

    const vulnerableDetail = hasChildrenOrElderly
      ? `Your profile includes children or older adults—keep outdoor strolls inside ${ventilation.startLabel}–${ventilation.endLabel} and monitor fatigue or cough.`
      : `Children and adults 65+ absorb higher PM2.5 per body weight. Schedule errands away from the ${ventilation.peakHourLabel} peak.`;

    const asthmaStatus =
      activeAqi <= 50
        ? 'Low trigger risk'
        : activeAqi <= 120
          ? 'Moderate trigger risk'
          : 'High airway trigger';

    const asthmaDetail = hasAsthma
      ? `Asthma sensitivity enabled: keep rescue inhaler handy, avoid NO₂ traffic plumes (${no2} µg/m³), and run indoor filtration on medium.`
      : `Combined PM2.5 (${pm25} µg/m³) and NO₂ (${no2} µg/m³) can irritate sensitive airways; pre-filter bedrooms 45 min before sleep.`;

    const commuteStatus =
      profile.commuteMode === 'remote'
        ? 'Zero commute exposure'
        : no2 >= 45 || activeAqi > 120
          ? 'Reroute off arterials'
          : 'Standard route fine';

    const commuteDetail =
      profile.commuteMode === 'car'
        ? 'Use cabin Recirculate mode in stop-and-go intersections to cut diesel exhaust spikes by up to 60%.'
        : profile.commuteMode === 'two-wheeler' ||
            profile.commuteMode === 'walk-cycle'
          ? 'Choose tree-lined side streets 150m away from main highways to lower inhaled particulate dose.'
          : 'Shift essential errands toward midday when thermal mixing disperses trapped ground-level smog.';

    return [
      {
        id: 'exercise',
        title: 'Outdoor Exercise',
        status: exerciseStatus,
        detail: exerciseDetail,
        accentHex: classification.accentHex,
        icon: Activity,
        prompt: 'Is it safe to go running outside right now?',
      },
      {
        id: 'mask',
        title: 'Mask Protection',
        status: maskStatus,
        detail: classification.maskGuidance,
        accentHex: activeAqi > 100 ? '#FF8A47' : '#35D49A',
        icon: ShieldAlert,
        prompt: 'Should I wear a mask today and what type?',
      },
      {
        id: 'ventilation',
        title: 'Home Ventilation',
        status: ventStatus,
        detail: ventilation.recommendation,
        accentHex: ventilation.isSafeToOpenWindows ? '#42E8FF' : '#FFC857',
        icon: Wind,
        prompt: 'When is the safest time to open windows today?',
      },
      {
        id: 'family',
        title: 'Children & Elderly',
        status: vulnerableStatus,
        detail: vulnerableDetail,
        accentHex: activeAqi > 100 ? '#FF5364' : '#35D49A',
        icon: Baby,
        prompt: 'What precautions should children and older adults take today?',
      },
      {
        id: 'asthma',
        title: 'Asthma & Airways',
        status: asthmaStatus,
        detail: asthmaDetail,
        accentHex: activeAqi > 120 ? '#FF5364' : activeAqi > 50 ? '#FFC857' : '#35D49A',
        icon: HeartPulse,
        prompt: 'How does today’s pollution affect asthma and sensitive lungs?',
      },
      {
        id: 'commute',
        title: 'Cleaner Commute',
        status: commuteStatus,
        detail: commuteDetail,
        accentHex: '#42E8FF',
        icon: Bike,
        prompt: 'Can I safely bike or commute outside today?',
      },
    ];
  }, [
    snapshot.pollutants.pm25,
    snapshot.pollutants.no2,
    classification,
    ventilation,
    activeAqi,
    hasAsthma,
    hasChildrenOrElderly,
    profile.commuteMode,
  ]);

  const riskProgress =
    classification.outdoorVerdict === 'RECOMMENDED'
      ? 26
      : classification.outdoorVerdict === 'CAUTION'
        ? 62
        : 92;

  return (
    <section aria-labelledby="smart-health-heading" className="flex flex-col gap-5">
      {/* Header + Visual Outdoor Activity Risk Indicator */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#111720] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="smart-health-heading"
            className="text-lg font-bold tracking-tight text-white"
          >
            Smart Health &amp; Safety Guidance
          </h2>
          <p className="mt-1 text-xs text-[#92A0B2]">
            Calibrated to {snapshot.location.name} live telemetry and your
            household profile.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <div className="flex items-center justify-between font-mono text-[11px] font-semibold">
            <span className="text-[#92A0B2]">OUTDOOR ACTIVITY</span>
            <span style={{ color: classification.accentHex }}>
              {classification.outdoorVerdict}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${riskProgress}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full"
              style={{
                background: getAqiGradientCss(paletteMode),
              }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-[#92A0B2]">
            <span>Recommended</span>
            <span>Caution</span>
            <span>Avoid</span>
          </div>
        </div>
      </div>

      {/* 6 Context-Aware Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.article
              key={card.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              whileHover={{ y: -2 }}
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111720] p-5 transition-colors hover:border-white/15"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#18222D]"
                      style={{ color: card.accentHex }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="text-sm font-bold text-white">
                      {card.title}
                    </h3>
                  </div>
                  <span
                    className="font-mono text-[11px] font-semibold"
                    style={{ color: card.accentHex }}
                  >
                    {card.status}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#92A0B2]">
                  {card.detail}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAskCopilot(card.prompt)}
                className="mt-4 self-start text-[11px] font-semibold text-[#42E8FF] transition-colors hover:text-[#B8FF5C] cursor-pointer"
              >
                Ask ATMOS AI for specifics →
              </button>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
