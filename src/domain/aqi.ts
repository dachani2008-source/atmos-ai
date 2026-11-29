import type {
  AqiScale,
  AqiSeverity,
  HourlyForecastPoint,
  OutdoorActivityVerdict,
  PaletteMode,
  PollutantReadings,
  RouteTravelMode,
} from './types';

export type AqiIconName = 'leaf' | 'cloud' | 'mask' | 'alert' | 'shield-alert' | 'octagon-alert';

export interface AqiClassification {
  severity: AqiSeverity;
  label: string;
  shortGuidance: string;
  maskGuidance: string;
  outdoorGuidance: string;
  accentHex: string;
  badgeTextHex: string;
  iconName: AqiIconName;
  outdoorVerdict: OutdoorActivityVerdict;
}

export interface VentilationWindow {
  startLabel: string;
  endLabel: string;
  averagePm25: number;
  averageAqi: number;
  peakHourLabel: string;
  peakAqi: number;
  isSafeToOpenWindows: boolean;
  recommendation: string;
}

export interface WinterSmogAssessment {
  riskLevel: 'Low' | 'Elevated' | 'High' | 'Critical';
  fineParticleRatio: number;
  dominantDriver: string;
  explanation: string;
}

const STANDARD_DARK_PALETTE: Record<AqiSeverity, { accent: string; badgeText: string }> = {
  good: { accent: '#34D399', badgeText: '#0B0F19' },
  moderate: { accent: '#FBBF24', badgeText: '#0B0F19' },
  sensitive: { accent: '#FB923C', badgeText: '#0B0F19' },
  unhealthy: { accent: '#F87171', badgeText: '#0B0F19' },
  'very-unhealthy': { accent: '#A78BFA', badgeText: '#0B0F19' },
  hazardous: { accent: '#BE123C', badgeText: '#FFFFFF' },
};

const COLORBLIND_SAFE_PALETTE: Record<AqiSeverity, { accent: string; badgeText: string }> = {
  good: { accent: '#2DD4BF', badgeText: '#0B0F19' }, // Teal
  moderate: { accent: '#FACC15', badgeText: '#0B0F19' }, // Gold
  sensitive: { accent: '#EA580C', badgeText: '#FFFFFF' }, // Burnt Orange
  unhealthy: { accent: '#E879F9', badgeText: '#0B0F19' }, // Magenta
  'very-unhealthy': { accent: '#818CF8', badgeText: '#0B0F19' }, // Indigo Violet
  hazardous: { accent: '#4F46E5', badgeText: '#FFFFFF' }, // Deep Indigo
};

/**
 * Continuous Apple Weather-style AQI gradient spectrum for both standard
 * 6-tier recognition and Deuteranopia colorblind-safe viewing.
 */
export function getAqiGradientCss(paletteMode: PaletteMode = 'standard'): string {
  if (paletteMode === 'colorblind') {
    return 'linear-gradient(90deg, #2DD4BF 0%, #FACC15 20%, #EA580C 42%, #E879F9 66%, #818CF8 84%, #4F46E5 100%)';
  }
  return 'linear-gradient(90deg, #00E400 0%, #FFFF00 20%, #FF7E00 40%, #FF0000 60%, #8F3F97 80%, #7E0023 100%)';
}

/**
 * Computes Indian CPCB National Air Quality Index (NAQI) sub-index for PM2.5
 * using official CPCB 24-hour concentration breakpoints (µg/m³).
 */
export function computeIndiaPm25Aqi(pm25: number): number {
  const value = Math.max(0, Number.isFinite(pm25) ? pm25 : 0);
  const breakpoints: Array<[number, number, number, number]> = [
    [0, 30, 0, 50],
    [30, 60, 51, 100],
    [60, 90, 101, 200],
    [90, 120, 201, 300],
    [120, 250, 301, 400],
    [250, 500, 401, 500],
  ];

  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (value <= cHigh) {
      const span = cHigh - cLow || 1;
      return Math.round(((iHigh - iLow) / span) * (value - cLow) + iLow);
    }
  }

  return 500;
}

/**
 * Classifies AQI into the official 6-tier US EPA / Indian CPCB bands with
 * OLED-friendly Modern Dark Mode hex colors, optional Deuteranopia colorblind-safe
 * palette, WCAG AA badge contrast, and distinct non-hue-only icons.
 */
export function classifyAqi(
  rawAqi: number,
  scale: AqiScale = 'us',
  paletteMode: PaletteMode = 'standard',
): AqiClassification {
  const aqi = Math.max(0, Number.isFinite(rawAqi) ? rawAqi : 0);
  const palette =
    paletteMode === 'colorblind' ? COLORBLIND_SAFE_PALETTE : STANDARD_DARK_PALETTE;

  if (aqi <= 50) {
    return {
      severity: 'good',
      label: 'Good Air',
      shortGuidance: "You're breathing relatively clean air today.",
      maskGuidance: 'No mask required outdoors.',
      outdoorGuidance: 'Ideal window for running, cycling, and open-window airing.',
      accentHex: palette.good.accent,
      badgeTextHex: palette.good.badgeText,
      iconName: 'leaf',
      outdoorVerdict: 'RECOMMENDED',
    };
  }

  if (aqi <= 100) {
    return {
      severity: 'moderate',
      label: scale === 'india' ? 'Satisfactory' : 'Moderate',
      shortGuidance: 'Acceptable air quality; sensitive groups should pace intense exertion near roadways.',
      maskGuidance: 'Optional for asthma or COPD sensitivities in dense traffic.',
      outdoorGuidance: 'Outdoor activity is generally fine; prefer parks away from arterial roads.',
      accentHex: palette.moderate.accent,
      badgeTextHex: palette.moderate.badgeText,
      iconName: 'cloud',
      outdoorVerdict: 'RECOMMENDED',
    };
  }

  const sensitiveCutoff = scale === 'india' ? 200 : 150;
  if (aqi <= sensitiveCutoff) {
    return {
      severity: 'sensitive',
      label: scale === 'india' ? 'Moderate-Poor' : 'Sensitive Groups',
      shortGuidance: 'Elevated fine particulates; shorten vigorous outdoor workouts and protect sensitive lungs.',
      maskGuidance: 'Wear a well-fitted N95/KF94 mask for commutes or >30 min outdoors.',
      outdoorGuidance: 'Move intense cardio indoors; keep windows shut during traffic rush hours.',
      accentHex: palette.sensitive.accent,
      badgeTextHex: palette.sensitive.badgeText,
      iconName: 'mask',
      outdoorVerdict: 'CAUTION',
    };
  }

  const unhealthyCutoff = scale === 'india' ? 300 : 200;
  if (aqi <= unhealthyCutoff) {
    return {
      severity: 'unhealthy',
      label: scale === 'india' ? 'Poor' : 'Unhealthy',
      shortGuidance: 'Unhealthy urban particulate levels; everyone should reduce prolonged outdoor exertion.',
      maskGuidance: 'N95/FFP2 respirator recommended for outdoor travel and cycling.',
      outdoorGuidance: 'Shift workouts indoors; close windows and run bedroom filtration.',
      accentHex: palette.unhealthy.accent,
      badgeTextHex: palette.unhealthy.badgeText,
      iconName: 'alert',
      outdoorVerdict: 'AVOID',
    };
  }

  const veryUnhealthyCutoff = scale === 'india' ? 400 : 300;
  if (aqi <= veryUnhealthyCutoff) {
    return {
      severity: 'very-unhealthy',
      label: scale === 'india' ? 'Very Poor' : 'Very Unhealthy',
      shortGuidance: 'Heavy urban haze; prolonged outdoor exposure strains airways even for healthy adults.',
      maskGuidance: 'N95/FFP2 respirator strongly recommended for all outdoor travel.',
      outdoorGuidance: 'Keep children and older adults indoors; run indoor filtration continuously.',
      accentHex: palette['very-unhealthy'].accent,
      badgeTextHex: palette['very-unhealthy'].badgeText,
      iconName: 'shield-alert',
      outdoorVerdict: 'AVOID',
    };
  }

  return {
    severity: 'hazardous',
    label: scale === 'india' ? 'Severe Smog' : 'Hazardous',
    shortGuidance: 'Acute winter smog event; minimize outdoor exposure and maintain a purified indoor sanctuary.',
    maskGuidance: 'Sealed N95/N99 mask essential outdoors; check nose-bridge seal.',
    outdoorGuidance: 'Pause outdoor exercise and morning walks; seal window drafts and purify bedrooms.',
    accentHex: palette.hazardous.accent,
    badgeTextHex: palette.hazardous.badgeText,
    iconName: 'octagon-alert',
    outdoorVerdict: 'AVOID',
  };
}

/**
 * Berkeley Earth PM2.5 rule of thumb: ~22 µg/m³ for 24h ≈ 1 cigarette.
 */
export function calculateCigaretteEquivalents(pm25: number): number {
  const safePm25 = Math.max(0, Number.isFinite(pm25) ? pm25 : 0);
  return Math.round((safePm25 / 22) * 10) / 10;
}

/**
 * Estimates daily inhaled PM2.5 mass (µg/day) based on ambient PM2.5,
 * outdoor duration, indoor infiltration factor, and mask protection.
 */
export function calculateDailyInhalationDoseUg(params: {
  ambientPm25: number;
  hoursOutdoors: number;
  indoorInfiltrationFactor: number;
  outdoorMaskEfficiency?: number;
}): number {
  const pm25 = Math.max(0, Number.isFinite(params.ambientPm25) ? params.ambientPm25 : 0);
  const outdoorHours = Math.min(24, Math.max(0, params.hoursOutdoors));
  const indoorHours = 24 - outdoorHours;
  const infiltration = Math.min(1, Math.max(0.08, params.indoorInfiltrationFactor));
  const maskEff = Math.min(0.95, Math.max(0, params.outdoorMaskEfficiency ?? 0));

  const m3PerHour = 15 / 24;
  const outdoorDose = pm25 * (1 - maskEff) * outdoorHours * m3PerHour;
  const indoorDose = pm25 * infiltration * indoorHours * m3PerHour;

  return Math.round(outdoorDose + indoorDose);
}

/**
 * Estimates total PM2.5 mass (µg) inhaled along a single trip based on
 * travel mode minute-ventilation rates (cycling/walking breathe more air/min
 * than driving in a closed cabin) and average sampled ambient PM2.5.
 */
export function calculateRouteInhaledUg(params: {
  avgPm25: number;
  durationMin: number;
  mode: RouteTravelMode;
}): number {
  const pm25 = Math.max(0, Number.isFinite(params.avgPm25) ? params.avgPm25 : 0);
  const durationHours = Math.max(0, Number.isFinite(params.durationMin) ? params.durationMin : 0) / 60;

  // Approximate ventilation rate (m³/hour) × cabin penetration factor
  const effectiveIntakeM3PerHour =
    params.mode === 'cycling'
      ? 2.1
      : params.mode === 'foot'
        ? 1.35
        : 0.55 * 0.7; // Driving seated with partial cabin filtration

  return Math.round(pm25 * durationHours * effectiveIntakeM3PerHour * 10) / 10;
}

/**
 * Scans 24-hour forecast points to identify the lowest-pollution 2-hour window
 * for brief indoor airing and the worst peak smog hour to avoid.
 */
export function findSafeVentilationWindows(
  hourly: HourlyForecastPoint[],
  scale: AqiScale = 'us',
): VentilationWindow {
  if (hourly.length === 0) {
    return {
      startLabel: '14:00',
      endLabel: '16:00',
      averagePm25: 0,
      averageAqi: 0,
      peakHourLabel: '07:00',
      peakAqi: 0,
      isSafeToOpenWindows: false,
      recommendation: 'Hourly forecast unavailable; rely on mechanical indoor filtration.',
    };
  }

  const getAqi = (pt: HourlyForecastPoint) =>
    scale === 'india' ? pt.indiaAqi : pt.usAqi;

  let bestStartIdx = 0;
  let bestAvgPm25 = Number.POSITIVE_INFINITY;
  let bestAvgAqi = Number.POSITIVE_INFINITY;

  const windowSpan = hourly.length >= 2 ? 2 : 1;
  for (let i = 0; i <= hourly.length - windowSpan; i++) {
    const slice = hourly.slice(i, i + windowSpan);
    const avgPm25 =
      slice.reduce((sum, item) => sum + item.pm25, 0) / slice.length;
    const avgAqi =
      slice.reduce((sum, item) => sum + getAqi(item), 0) / slice.length;
    if (avgPm25 < bestAvgPm25) {
      bestAvgPm25 = avgPm25;
      bestAvgAqi = avgAqi;
      bestStartIdx = i;
    }
  }

  let peakPoint = hourly[0];
  for (const pt of hourly) {
    if (getAqi(pt) > getAqi(peakPoint)) {
      peakPoint = pt;
    }
  }

  const startLabel = hourly[bestStartIdx].hourLabel;
  const endIdx = Math.min(hourly.length - 1, bestStartIdx + windowSpan - 1);
  const endLabel = hourly[endIdx].hourLabel;
  const roundedPm25 = Math.round(bestAvgPm25 * 10) / 10;
  const roundedAqi = Math.round(bestAvgAqi);
  const isSafeToOpenWindows = roundedPm25 <= 55;

  const recommendation = isSafeToOpenWindows
    ? `Best airing window is ${startLabel}–${endLabel} (avg PM2.5 ${roundedPm25} µg/m³). Cross-ventilate briefly for 15–20 minutes.`
    : `Even the cleanest window (${startLabel}–${endLabel}) stays elevated at ${roundedPm25} µg/m³. Keep windows sealed and rely on HEPA or DIY box-fan filtration; open briefly for 5 minutes only if CO₂ feels stuffy.`;

  return {
    startLabel,
    endLabel,
    averagePm25: roundedPm25,
    averageAqi: roundedAqi,
    peakHourLabel: peakPoint.hourLabel,
    peakAqi: Math.round(getAqi(peakPoint)),
    isSafeToOpenWindows,
    recommendation,
  };
}

/**
 * Evaluates winter thermal-inversion smog risk from combustion fine-particle
 * ratio (PM2.5/PM10) and traffic NO₂ levels.
 */
export function assessWinterSmogRisk(
  pollutants: PollutantReadings,
): WinterSmogAssessment {
  const pm25 = Math.max(0, pollutants.pm25);
  const pm10 = Math.max(pm25, pollutants.pm10, 1);
  const fineParticleRatio = Math.round((pm25 / pm10) * 100) / 100;

  let dominantDriver = 'Mixed urban dust and background aerosols';
  if (fineParticleRatio >= 0.65 && pollutants.no2 >= 45) {
    dominantDriver = 'Combustion & vehicle exhaust trapped by thermal inversion';
  } else if (fineParticleRatio >= 0.65) {
    dominantDriver = 'Fine combustion aerosols (biomass, heating, regional smog)';
  } else if (pollutants.no2 >= 50) {
    dominantDriver = 'Dense roadway diesel & traffic NO₂ emissions';
  } else if (pollutants.pm10 - pollutants.pm25 >= 60) {
    dominantDriver = 'Coarse road dust & construction particulates';
  }

  let riskLevel: WinterSmogAssessment['riskLevel'] = 'Low';
  if (pm25 >= 150) {
    riskLevel = 'Critical';
  } else if (pm25 >= 75) {
    riskLevel = 'High';
  } else if (pm25 >= 35) {
    riskLevel = 'Elevated';
  }

  const explanation =
    fineParticleRatio >= 0.65
      ? `Fine particles (PM2.5) make up ${Math.round(fineParticleRatio * 100)}% of coarse particulate mass—typical of stagnant winter inversions trapping combustion smoke.`
      : `Fine particles represent ${Math.round(fineParticleRatio * 100)}% of PM10, pointing to a mix of surface dust and local exhaust.`;

  return {
    riskLevel,
    fineParticleRatio,
    dominantDriver,
    explanation,
  };
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}
