import type {
  AqiScale,
  AqiSeverity,
  HourlyForecastPoint,
  PollutantReadings,
} from './types';

export interface AqiClassification {
  severity: AqiSeverity;
  label: string;
  shortGuidance: string;
  maskGuidance: string;
  outdoorGuidance: string;
  accentHex: string;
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
 * Classifies AQI into accessible, non-hue-only severity guidance supporting
 * both US EPA AQI and Indian CPCB NAQI thresholds.
 */
export function classifyAqi(
  rawAqi: number,
  scale: AqiScale = 'us',
): AqiClassification {
  const aqi = Math.max(0, Number.isFinite(rawAqi) ? rawAqi : 0);

  if (aqi <= 50) {
    return {
      severity: 'good',
      label: 'Good',
      shortGuidance: 'Clean air with minimal respiratory impact.',
      maskGuidance: 'No mask required outdoors.',
      outdoorGuidance: 'Normal outdoor activity and natural ventilation safe.',
      accentHex: '#34D399',
    };
  }

  if (aqi <= 100) {
    return {
      severity: 'moderate',
      label: scale === 'india' ? 'Satisfactory' : 'Moderate',
      shortGuidance: 'Acceptable air quality; unusually sensitive individuals should monitor symptoms.',
      maskGuidance: 'Optional for asthma or COPD patients near heavy traffic.',
      outdoorGuidance: 'Cross-ventilate mid-afternoon; avoid roadside jogging at rush hour.',
      accentHex: '#FBBF24',
    };
  }

  const poorCutoff = scale === 'india' ? 200 : 150;
  if (aqi <= poorCutoff) {
    return {
      severity: 'poor',
      label: scale === 'india' ? 'Moderate-Poor' : 'Unhealthy for Sensitive',
      shortGuidance: 'Elevated fine particulates; children, seniors, and asthmatics feel breathing strain.',
      maskGuidance: 'Wear a well-fitted N95/KF94 mask for commutes or >30 min outdoors.',
      outdoorGuidance: 'Move strenuous exercise indoors; keep windows shut during rush hours.',
      accentHex: '#FB923C',
    };
  }

  const veryPoorCutoff = scale === 'india' ? 300 : 250;
  if (aqi <= veryPoorCutoff) {
    return {
      severity: 'very-poor',
      label: 'Very Poor',
      shortGuidance: 'Heavy urban haze; prolonged exposure triggers coughing and airway inflammation for everyone.',
      maskGuidance: 'N95/FFP2 respirator strongly recommended for all outdoor travel.',
      outdoorGuidance: 'Keep children and older adults indoors; run indoor filtration continuously.',
      accentHex: '#F87171',
    };
  }

  return {
    severity: 'severe',
    label: 'Severe Smog',
    shortGuidance: 'Acute winter smog emergency; hazardous PM2.5 levels affect healthy lungs within hours.',
    maskGuidance: 'Sealed N95/N99 mask mandatory outdoors; avoid valve masks in crowds.',
    outdoorGuidance: 'Suspend outdoor sports and morning walks; seal window drafts and purify one clean room.',
    accentHex: '#FB7185',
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
 * Uses ~15 m³/day average minute-ventilation air intake.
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
