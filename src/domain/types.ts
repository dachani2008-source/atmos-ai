export type AqiScale = 'us' | 'india';

export type AqiSeverity =
  | 'good'
  | 'moderate'
  | 'poor'
  | 'very-poor'
  | 'severe';

export type GroupScope = 'individual' | 'family' | 'community';

export type SensitiveGroup = 'children' | 'elderly' | 'asthma' | 'pregnant';

export type CommuteMode =
  | 'car'
  | 'two-wheeler'
  | 'public-transit'
  | 'walk-cycle'
  | 'remote';

export type CookingFuel =
  | 'lpg'
  | 'induction-electric'
  | 'biomass-wood'
  | 'mixed';

export type PurifierAccess = 'hepa' | 'diy-fan' | 'none';

export type ActionCategory =
  | 'low-emission-routine'
  | 'indoor-hack'
  | 'sustainable-alternative';

export interface CityLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface PollutantReadings {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  no2: number; // µg/m³
  o3: number; // µg/m³
  so2: number; // µg/m³
  co: number; // µg/m³
}

export interface HourlyForecastPoint {
  time: string; // ISO or HH:00
  hourLabel: string;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
}

export interface AirQualitySnapshot {
  location: CityLocation;
  timestamp: string;
  source: 'live-open-meteo' | 'cached-baseline';
  usAqi: number;
  indiaAqi: number;
  pollutants: PollutantReadings;
  hourly: HourlyForecastPoint[];
}

export interface HouseholdProfile {
  groupScope: GroupScope;
  householdSize: number;
  sensitiveGroups: SensitiveGroup[];
  commuteMode: CommuteMode;
  cookingFuel: CookingFuel;
  purifierAccess: PurifierAccess;
  outdoorHoursPerDay: number;
}

export interface ActionItem {
  id: string;
  title: string;
  category: ActionCategory;
  timing: string;
  summary: string;
  directImpactExplanation: string;
  co2KgPerWeek: number;
  indoorPm25ReductionPct: number;
  personalExposureReductionPct: number;
  costLabel: 'Zero cost' | 'Low cost' | 'Moderate';
  relevantCommutes?: CommuteMode[];
  relevantFuels?: CookingFuel[];
  minAqi?: number;
}

export interface ImpactSummary {
  selectedCount: number;
  weeklyCo2SavedKg: number;
  annualCo2SavedKg: number;
  baselineIndoorPm25: number;
  projectedIndoorPm25: number;
  indoorPm25DropPct: number;
  baselineDailyDoseUg: number;
  projectedDailyDoseUg: number;
  exposureReductionPct: number;
  communityHouseholds: number;
  communityAnnualCo2SavedKg: number;
  equivalentMatureTrees: number;
}

export interface AiRecommendationItem {
  title: string;
  scheduleOrTrigger: string;
  steps: string[];
  directImpact: string;
  estimatedCo2WeeklyKg: number;
  estimatedExposureDropPct: number;
  effort: 'Quick Win' | 'Daily Habit' | 'Household Upgrade';
}

export interface AiTailoredPlan {
  generatedAt: string;
  model: string;
  winterSmogBrief: string;
  immediateHealthAlert: string;
  lowEmissionRoutines: AiRecommendationItem[];
  indoorAirHacks: AiRecommendationItem[];
  sustainableAlternatives: AiRecommendationItem[];
  communityMultiplierNote: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
