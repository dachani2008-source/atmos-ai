export type AqiScale = 'us' | 'india';

export type PaletteMode = 'standard' | 'colorblind';

export type AqiSeverity =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very-unhealthy'
  | 'hazardous';

export type OutdoorActivityVerdict = 'RECOMMENDED' | 'CAUTION' | 'AVOID';

export type PollutantLayer = 'aqi' | 'pm25' | 'pm10' | 'no2' | 'o3';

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

export interface WeatherSnapshot {
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  isLive: boolean;
}

export interface HourlyForecastPoint {
  time: string; // ISO or HH:00
  hourLabel: string;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
  pm10?: number;
}

export interface DailyForecastPoint {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Mon, Tue, Today
  avgUsAqi: number;
  avgIndiaAqi: number;
  peakUsAqi: number;
  avgPm25: number;
  avgPm10: number;
  isForecast: boolean;
}

export interface AirQualitySnapshot {
  location: CityLocation;
  timestamp: string;
  source: 'live-open-meteo' | 'cached-baseline';
  usAqi: number;
  indiaAqi: number;
  pollutants: PollutantReadings;
  weather?: WeatherSnapshot;
  hourly: HourlyForecastPoint[];
  daily?: DailyForecastPoint[];
}

export interface MapStationPoint {
  id: string;
  name: string;
  sector: string;
  latitude: number;
  longitude: number;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  distanceKm: number;
  source: 'live-open-meteo' | 'modeled-fallback';
}

export interface CleanAirPlace {
  id: string;
  name: string;
  kind: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
  bestTimeWindow: string;
  source: 'live-open-meteo' | 'modeled-fallback';
}

export type RouteTravelMode = 'cycling' | 'foot' | 'driving';

export interface RouteOption {
  id: string;
  label: string;
  tier: 'cleanest' | 'moderate' | 'high';
  distanceKm: number;
  durationMin: number;
  avgPm25: number;
  avgUsAqi: number;
  avgIndiaAqi: number;
  estimatedInhaledUg: number;
  exposureDeltaPct: number; // negative = cleaner than highest exposure route
  coordinates: Array<[number, number]>; // [lat, lon]
  dataProvenance: 'live-osrm-open-meteo' | 'unavailable';
}

export interface CommunityReport {
  id: string;
  category: 'smoke' | 'construction-dust' | 'waste-burning' | 'traffic-idling' | 'clean-air-win';
  title: string;
  area: string;
  notes: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
  upvotes: number;
}

export interface NotificationPreferences {
  aqiThreshold: number;
  alertOnSpikes: boolean;
  alertOnCleanWindow: boolean;
  alertOnCleanerRoute: boolean;
}

export interface SmartNotification {
  id: string;
  kind: 'spike' | 'alert' | 'window' | 'route' | 'forecast';
  severity: 'info' | 'warning' | 'critical' | 'positive';
  title: string;
  body: string;
  actionLabel?: string;
  targetView?: string;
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

export interface ExposureTrendPoint {
  dayIndex: number; // 1..30
  dateLabel: string; // e.g., "Nov 12" or "Today"
  ambientPm25: number; // µg/m³
  personalReductionPct: number; // % reduction vs unmitigated baseline
  communityReductionPct: number; // % reduction average across local cohort
  deltaVsCommunityPct: number; // personalReductionPct - communityReductionPct
  unmitigatedDoseUg: number; // µg/day without actions
  personalDoseUg: number; // µg/day with user's active habits
  communityDoseUg: number; // µg/day for community average
  ugSavedVsBaseline: number; // µg/day avoided by user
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

export interface AtmosAiInsight {
  verdict: OutdoorActivityVerdict;
  recommendation: string;
  confidence: 'High' | 'Medium' | 'Limited';
  summary: string;
  supportingData: string[];
  relevantPollutants: string[];
  suggestedActions: string[];
  timeContext: string;
  dataProvenance: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  insight?: AtmosAiInsight;
  timestamp: string;
}
