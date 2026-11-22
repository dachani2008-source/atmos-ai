import { computeIndiaPm25Aqi } from './aqi';
import type { AirQualitySnapshot, CityLocation, HourlyForecastPoint } from './types';

export const FEATURED_CITIES: readonly CityLocation[] = [
  {
    id: 'new-delhi',
    name: 'New Delhi',
    region: 'Delhi NCR',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    id: 'gurugram',
    name: 'Gurugram',
    region: 'Haryana',
    country: 'India',
    latitude: 28.4595,
    longitude: 77.0266,
  },
  {
    id: 'lahore',
    name: 'Lahore',
    region: 'Punjab',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
  },
  {
    id: 'beijing',
    name: 'Beijing',
    region: 'Beijing',
    country: 'China',
    latitude: 39.9042,
    longitude: 116.4074,
  },
  {
    id: 'london',
    name: 'London',
    region: 'Greater London',
    country: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
  },
];

interface BaselineSeed {
  usAqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  so2: number;
  co: number;
}

const BASELINE_SEEDS: Record<string, BaselineSeed> = {
  'new-delhi': { usAqi: 312, pm25: 198, pm10: 286, no2: 74, o3: 32, so2: 19, co: 1850 },
  gurugram: { usAqi: 278, pm25: 164, pm10: 245, no2: 66, o3: 36, so2: 16, co: 1520 },
  lahore: { usAqi: 326, pm25: 214, pm10: 302, no2: 71, o3: 28, so2: 22, co: 1940 },
  bengaluru: { usAqi: 96, pm25: 34, pm10: 62, no2: 31, o3: 54, so2: 8, co: 540 },
  beijing: { usAqi: 168, pm25: 84, pm10: 126, no2: 52, o3: 41, so2: 14, co: 1090 },
  london: { usAqi: 42, pm25: 10, pm10: 18, no2: 24, o3: 48, so2: 4, co: 290 },
};

/**
 * Generates a realistic diurnal winter-inversion curve (higher at dawn/night,
 * dipping during 13:00–16:00 solar boundary-layer mixing).
 */
function buildHourlyBaseline(seed: BaselineSeed): HourlyForecastPoint[] {
  const diurnalMultipliers = [
    1.14, 1.16, 1.18, 1.2, 1.22, 1.25, 1.28, 1.24, 1.15, 1.02, 0.9, 0.8,
    0.72, 0.66, 0.64, 0.68, 0.78, 0.92, 1.04, 1.12, 1.16, 1.18, 1.16, 1.14,
  ];
  const today = new Date().toISOString().slice(0, 10);

  return diurnalMultipliers.map((mult, hour) => {
    const label = `${String(hour).padStart(2, '0')}:00`;
    const pm25 = Math.round(seed.pm25 * mult * 10) / 10;
    const usAqi = Math.min(500, Math.round(seed.usAqi * mult));
    const indiaAqi = computeIndiaPm25Aqi(pm25);

    return {
      time: `${today}T${label}`,
      hourLabel: label,
      usAqi,
      indiaAqi,
      pm25,
    };
  });
}

export function buildBaselineSnapshot(location: CityLocation): AirQualitySnapshot {
  const seed = BASELINE_SEEDS[location.id] ?? {
    usAqi: 128,
    pm25: 48,
    pm10: 78,
    no2: 38,
    o3: 46,
    so2: 10,
    co: 720,
  };

  return {
    location,
    timestamp: new Date().toISOString(),
    source: 'cached-baseline',
    usAqi: seed.usAqi,
    indiaAqi: computeIndiaPm25Aqi(seed.pm25),
    pollutants: {
      pm25: seed.pm25,
      pm10: seed.pm10,
      no2: seed.no2,
      o3: seed.o3,
      so2: seed.so2,
      co: seed.co,
    },
    hourly: buildHourlyBaseline(seed),
  };
}
