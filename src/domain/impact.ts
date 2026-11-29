import { calculateDailyInhalationDoseUg } from './aqi';
import type { ActionItem, HouseholdProfile, ImpactSummary } from './types';

/**
 * Evidence-backed catalog of low-emission routines, indoor air quality hacks,
 * and sustainable alternatives with transparent quantitative impact factors.
 */
export const ACTION_CATALOG: readonly ActionItem[] = [
  {
    id: 'shift-metro-carpool',
    title: 'Replace solo car commutes with metro, bus, or 3-person carpool',
    category: 'low-emission-routine',
    timing: 'Weekdays · 08:00 & 18:00',
    summary:
      'Cut peak-hour tailpipe NO₂ and PM2.5 emissions on daily work or school runs while avoiding cabin-intake exhaust spikes.',
    directImpactExplanation:
      'Eliminating 4 solo car trips/week avoids ~14.5 kg CO₂e and removes cold-start winter tailpipe soot that lingers under morning inversions.',
    co2KgPerWeek: 14.5,
    indoorPm25ReductionPct: 0,
    personalExposureReductionPct: 12,
    costLabel: 'Low cost',
    relevantCommutes: ['car', 'two-wheeler'],
  },
  {
    id: 'midday-ventilation-window',
    title: 'Air out rooms strictly during the afternoon dispersion window',
    category: 'low-emission-routine',
    timing: 'Daily · 13:00–16:00',
    summary:
      'Keep windows latched during dawn/dusk thermal inversions and open briefly only when boundary-layer mixing drops PM2.5.',
    directImpactExplanation:
      'Prevents morning smog surges from infiltrating bedrooms, reducing average indoor PM2.5 infiltration by ~18% at zero cost.',
    co2KgPerWeek: 0.4,
    indoorPm25ReductionPct: 18,
    personalExposureReductionPct: 14,
    costLabel: 'Zero cost',
  },
  {
    id: 'zero-engine-idling',
    title: 'Enforce 30-second engine-off rule at school gates & traffic signals',
    category: 'low-emission-routine',
    timing: 'Daily commutes & pickups',
    summary:
      'Turn off vehicle engines whenever stopped longer than 30 seconds, especially around school zones where children breathe near tailpipe height.',
    directImpactExplanation:
      'Saves ~3.2 kg CO₂e/week per vehicle and sharply lowers localized NO₂ hotspots outside schools and residential gates.',
    co2KgPerWeek: 3.2,
    indoorPm25ReductionPct: 0,
    personalExposureReductionPct: 6,
    costLabel: 'Zero cost',
    relevantCommutes: ['car', 'two-wheeler'],
  },
  {
    id: 'shift-outdoor-exercise',
    title: 'Move dawn outdoor walks to indoor mobility or mid-afternoon',
    category: 'low-emission-routine',
    timing: 'High-smog days (AQI > 150)',
    summary:
      'Deep aerobic breathing during early-morning winter smog multiplies inhaled fine-particle dose by 3–5×.',
    directImpactExplanation:
      'Shifting 45 minutes of high-ventilation exercise out of peak morning smog reduces daily personal PM2.5 lung dose by up to 24%.',
    co2KgPerWeek: 0,
    indoorPm25ReductionPct: 0,
    personalExposureReductionPct: 24,
    costLabel: 'Zero cost',
    minAqi: 120,
  },
  {
    id: 'corsi-rosenthal-hepa',
    title: 'Run a HEPA purifier or DIY MERV-13 Corsi-Rosenthal box in bedrooms',
    category: 'indoor-hack',
    timing: 'Continuous · Sleep hours',
    summary:
      'A box fan taped to four MERV-13 filters delivers 4–6 air changes per hour at a fraction of commercial purifier cost.',
    directImpactExplanation:
      'Cuts indoor PM2.5 by ~48% within 45 minutes, protecting lungs during 8 hours of overnight recovery when outdoor smog peaks.',
    co2KgPerWeek: 0,
    indoorPm25ReductionPct: 48,
    personalExposureReductionPct: 32,
    costLabel: 'Low cost',
  },
  {
    id: 'wet-mopping-protocol',
    title: 'Switch from dry brooming to damp microfiber mopping',
    category: 'indoor-hack',
    timing: 'Daily household cleaning',
    summary:
      'Dry sweeping resuspends settled winter soot, heavy metals, and PM10 back into breathing zones for hours.',
    directImpactExplanation:
      'Captures settled dust directly in water instead of re-aerosolizing it, trimming indoor particulate spikes by ~14%.',
    co2KgPerWeek: 0.2,
    indoorPm25ReductionPct: 14,
    personalExposureReductionPct: 9,
    costLabel: 'Zero cost',
  },
  {
    id: 'kitchen-exhaust-lid',
    title: 'Cook with pot lids on and run kitchen exhaust 10 min post-cooking',
    category: 'indoor-hack',
    timing: 'Every hot meal',
    summary:
      'High-heat frying and gas flames generate brief indoor PM2.5 spikes above 250 µg/m³ plus NO₂.',
    directImpactExplanation:
      'Vents cooking aerosols immediately at the source—reducing indoor kitchen PM2.5 buildup by ~22% and cutting gas use by ~1.4 kg CO₂e/week.',
    co2KgPerWeek: 1.4,
    indoorPm25ReductionPct: 22,
    personalExposureReductionPct: 15,
    costLabel: 'Zero cost',
  },
  {
    id: 'door-draft-sealing',
    title: 'Seal leaky window frames & door gaps with weather-stripping tape',
    category: 'indoor-hack',
    timing: 'One-time winter prep',
    summary:
      'Close millimeter-wide gaps under balcony doors and sliding windows where cold polluted night air seeps inside.',
    directImpactExplanation:
      'Lowers passive smog infiltration by ~16% and reduces winter room-heating energy loss by ~4.8 kg CO₂e/week.',
    co2KgPerWeek: 4.8,
    indoorPm25ReductionPct: 16,
    personalExposureReductionPct: 10,
    costLabel: 'Low cost',
  },
  {
    id: 'electric-induction-swap',
    title: 'Shift daily boiling & simmering to an electric induction cooktop',
    category: 'sustainable-alternative',
    timing: 'Daily kitchen routine',
    summary:
      'Eliminate indoor combustion NO₂ and carbon monoxide from gas or biomass flames during sealed-window winter days.',
    directImpactExplanation:
      'Removes indoor flame NO₂ completely, lowers indoor PM2.5 by ~15%, and cuts cooking emissions by ~6.5 kg CO₂e/week.',
    co2KgPerWeek: 6.5,
    indoorPm25ReductionPct: 15,
    personalExposureReductionPct: 11,
    costLabel: 'Moderate',
    relevantFuels: ['lpg', 'biomass-wood', 'mixed'],
  },
  {
    id: 'community-compost-no-burn',
    title: 'Replace winter leaf & waste burning with community composting',
    category: 'sustainable-alternative',
    timing: 'Weekly RWA / neighborhood',
    summary:
      'Open biomass burning emits dense carcinogenic PM2.5 right at ground level where families sleep and walk.',
    directImpactExplanation:
      'Diverting dry leaves into compost avoids ~8.2 kg CO₂e/week and eliminates acute neighborhood smoke plumes.',
    co2KgPerWeek: 8.2,
    indoorPm25ReductionPct: 6,
    personalExposureReductionPct: 8,
    costLabel: 'Zero cost',
  },
  {
    id: 'layered-warmth-efficient-heat',
    title: 'Use thermal layering & electric oil-fin heaters instead of coal/wood',
    category: 'sustainable-alternative',
    timing: 'Cold winter evenings',
    summary:
      'Avoid smoky biomass braziers or unvented kerosene heaters; insulate living rooms and set thermostats 2 °C lower with layers.',
    directImpactExplanation:
      'Cuts residential winter smoke and saves ~11.0 kg CO₂e/week while preventing hazardous indoor CO buildup.',
    co2KgPerWeek: 11.0,
    indoorPm25ReductionPct: 20,
    personalExposureReductionPct: 14,
    costLabel: 'Low cost',
    relevantFuels: ['biomass-wood', 'mixed'],
  },
  {
    id: 'local-seasonal-consolidated-errands',
    title: 'Batch errands into one low-emission trip & choose local winter produce',
    category: 'sustainable-alternative',
    timing: 'Weekly household planning',
    summary:
      'Combine grocery, pharmacy, and school runs into one chained trip—or walk with an N95 mask on moderate-AQI afternoons.',
    directImpactExplanation:
      'Cuts urban freight and short cold-engine trips, saving ~5.4 kg CO₂e/week per household.',
    co2KgPerWeek: 5.4,
    indoorPm25ReductionPct: 0,
    personalExposureReductionPct: 5,
    costLabel: 'Zero cost',
  },
];

/**
 * Scores and sorts actions by relevance to the household's location AQI,
 * commute, cooking fuel, and vulnerable family members.
 */
export function recommendActionsForProfile(
  profile: HouseholdProfile,
  currentAqi: number,
): ActionItem[] {
  const scored = ACTION_CATALOG.map((action) => {
    let score = 10;

    if (
      action.relevantCommutes &&
      action.relevantCommutes.includes(profile.commuteMode)
    ) {
      score += 25;
    }

    if (
      action.relevantFuels &&
      action.relevantFuels.includes(profile.cookingFuel)
    ) {
      score += 22;
    }

    if (action.minAqi && currentAqi >= action.minAqi) {
      score += 20;
    }

    if (
      profile.purifierAccess === 'none' &&
      action.id === 'corsi-rosenthal-hepa'
    ) {
      score += 30;
    }

    if (
      profile.sensitiveGroups.length > 0 &&
      action.personalExposureReductionPct >= 14
    ) {
      score += 15;
    }

    if (
      profile.groupScope === 'community' &&
      action.id === 'community-compost-no-burn'
    ) {
      score += 25;
    }

    return { action, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.action);
}

/**
 * Calculates quantified direct personal, indoor, and community-scale impact
 * from the user's currently committed low-emission choices.
 * Applies multiplicative (diminishing-return) reduction math so percentages
 * remain physically realistic and never exceed physical bounds.
 */
export function calculateImpactSummary(params: {
  selectedActionIds: string[];
  profile: HouseholdProfile;
  ambientPm25: number;
  communityHouseholds: number;
}): ImpactSummary {
  const selectedSet = new Set(params.selectedActionIds);
  const selectedActions = ACTION_CATALOG.filter((item) =>
    selectedSet.has(item.id),
  );

  const safeAmbientPm25 = Math.max(
    0,
    Number.isFinite(params.ambientPm25) ? params.ambientPm25 : 0,
  );
  const households = Math.max(
    1,
    Math.min(1000, Math.round(params.communityHouseholds || 1)),
  );

  // Baseline indoor infiltration depends on whether household already runs HEPA
  const baseInfiltration =
    params.profile.purifierAccess === 'hepa'
      ? 0.42
      : params.profile.purifierAccess === 'diy-fan'
        ? 0.52
        : 0.72;

  const baselineIndoorPm25 = Math.round(safeAmbientPm25 * baseInfiltration * 10) / 10;

  // Multiplicative indoor PM2.5 reduction capped at 82% max realistic drop
  let remainingIndoorFactor = 1;
  let remainingExposureFactor = 1;
  let weeklyCo2SavedKg = 0;

  for (const action of selectedActions) {
    weeklyCo2SavedKg += action.co2KgPerWeek;
    remainingIndoorFactor *= 1 - action.indoorPm25ReductionPct / 100;
    remainingExposureFactor *= 1 - action.personalExposureReductionPct / 100;
  }

  const indoorDropFraction = Math.min(0.82, Math.max(0, 1 - remainingIndoorFactor));
  const projectedInfiltration = Math.max(
    0.1,
    baseInfiltration * (1 - indoorDropFraction),
  );
  const projectedIndoorPm25 =
    Math.round(safeAmbientPm25 * projectedInfiltration * 10) / 10;

  const baselineDailyDoseUg = calculateDailyInhalationDoseUg({
    ambientPm25: safeAmbientPm25,
    hoursOutdoors: params.profile.outdoorHoursPerDay,
    indoorInfiltrationFactor: baseInfiltration,
    outdoorMaskEfficiency: 0,
  });

  const exposureDropFraction = Math.min(
    0.78,
    Math.max(0, 1 - remainingExposureFactor),
  );
  const projectedDailyDoseUg = Math.round(
    baselineDailyDoseUg * (1 - exposureDropFraction),
  );

  const roundedWeeklyCo2 = Math.round(weeklyCo2SavedKg * 10) / 10;
  const annualCo2SavedKg = Math.round(roundedWeeklyCo2 * 52);
  const communityAnnualCo2SavedKg = Math.round(annualCo2SavedKg * households);
  // 1 mature urban tree absorbs ~21 kg CO₂/year
  const equivalentMatureTrees = Math.round(communityAnnualCo2SavedKg / 21);

  return {
    selectedCount: selectedActions.length,
    weeklyCo2SavedKg: roundedWeeklyCo2,
    annualCo2SavedKg,
    baselineIndoorPm25,
    projectedIndoorPm25,
    indoorPm25DropPct: Math.round(indoorDropFraction * 100),
    baselineDailyDoseUg,
    projectedDailyDoseUg,
    exposureReductionPct: Math.round(exposureDropFraction * 100),
    communityHouseholds: households,
    communityAnnualCo2SavedKg,
    equivalentMatureTrees,
  };
}

/**
 * Generates a deterministic 30-day comparative exposure-reduction trajectory
 * anchored to the selected city's current ambient PM2.5, the household's
 * committed low-emission/filtration actions, and neighborhood cohort averages.
 */
export function buildThirtyDayExposureTrends(params: {
  cityId: string;
  ambientPm25: number;
  profile: HouseholdProfile;
  selectedActionIds: string[];
  communityHouseholds: number;
  streakDays?: number;
  referenceDate?: Date;
}): import('./types').ExposureTrendPoint[] {
  const safeAmbientPm25 = Math.max(
    8,
    Number.isFinite(params.ambientPm25) ? params.ambientPm25 : 45,
  );
  const impact = calculateImpactSummary({
    selectedActionIds: params.selectedActionIds,
    profile: params.profile,
    ambientPm25: safeAmbientPm25,
    communityHouseholds: params.communityHouseholds,
  });

  // Deterministic city hash so different cities produce distinct realistic weather cycles
  let citySeed = 0;
  for (let i = 0; i < params.cityId.length; i++) {
    citySeed = (citySeed * 31 + params.cityId.charCodeAt(i)) % 997;
  }

  const targetPersonalPct = impact.exposureReductionPct;
  // Regional community cohort typically achieves 14%–26% exposure reduction, nudged by local engagement
  const cohortBasePct = Math.min(
    32,
    Math.max(14, 17 + Math.round(Math.log10(Math.max(1, params.communityHouseholds)) * 4)),
  );
  const streakBoost = Math.min(1, Math.max(0.2, (params.streakDays ?? 3) / 14));
  const baseDate = params.referenceDate ? new Date(params.referenceDate) : new Date();

  const baseInfiltration =
    params.profile.purifierAccess === 'hepa'
      ? 0.42
      : params.profile.purifierAccess === 'diy-fan'
        ? 0.52
        : 0.72;

  const points: import('./types').ExposureTrendPoint[] = [];

  for (let i = 0; i < 30; i++) {
    const daysAgo = 29 - i;
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - daysAgo);

    const dateLabel =
      daysAgo === 0
        ? 'Today'
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    // Synoptic 7-day & 13-day weather wave around the city's current ambient PM2.5
    const weatherWave =
      1 +
      0.16 * Math.sin((i + citySeed * 0.13) * 0.48) +
      0.09 * Math.cos((i + citySeed * 0.07) * 0.92);
    const dayAmbientPm25 =
      daysAgo === 0
        ? Math.round(safeAmbientPm25 * 10) / 10
        : Math.max(6, Math.round(safeAmbientPm25 * weatherWave * 10) / 10);

    // Habit ramp-up curve over the 30-day period converging cleanly on today's committed target
    const progress = i / 29;
    const rampFactor = 0.52 + 0.48 * Math.pow(progress, 0.72);
    const habitRipple = Math.sin((i + 2) * 0.75) * 2.4 * (1 - progress * 0.65);

    const rawPersonalPct =
      targetPersonalPct === 0
        ? 0
        : daysAgo === 0
          ? targetPersonalPct
          : targetPersonalPct * (rampFactor * (0.92 + 0.08 * streakBoost)) +
            habitRipple;

    const personalReductionPct = Math.round(
      Math.min(78, Math.max(0, rawPersonalPct)),
    );

    const communityRipple =
      Math.cos((i + citySeed * 0.05) * 0.55) * 2.8 + progress * 3.2;
    const communityReductionPct = Math.round(
      Math.min(48, Math.max(8, cohortBasePct + communityRipple)),
    );

    const unmitigatedDoseUg = calculateDailyInhalationDoseUg({
      ambientPm25: dayAmbientPm25,
      hoursOutdoors: params.profile.outdoorHoursPerDay,
      indoorInfiltrationFactor: baseInfiltration,
      outdoorMaskEfficiency: 0,
    });

    const personalDoseUg = Math.round(
      unmitigatedDoseUg * (1 - personalReductionPct / 100),
    );
    const communityDoseUg = Math.round(
      unmitigatedDoseUg * (1 - communityReductionPct / 100),
    );

    points.push({
      dayIndex: i + 1,
      dateLabel,
      ambientPm25: dayAmbientPm25,
      personalReductionPct,
      communityReductionPct,
      deltaVsCommunityPct: personalReductionPct - communityReductionPct,
      unmitigatedDoseUg,
      personalDoseUg,
      communityDoseUg,
      ugSavedVsBaseline: Math.max(0, unmitigatedDoseUg - personalDoseUg),
    });
  }

  return points;
}
