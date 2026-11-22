import { computeIndiaPm25Aqi } from '../src/domain/aqi';
import { buildBaselineSnapshot, FEATURED_CITIES } from '../src/domain/cities';
import type {
  AirQualitySnapshot,
  CityLocation,
  HourlyForecastPoint,
} from '../src/domain/types';
import { TtlLruCache } from './cache';
import {
  buildOpenMeteoAirQualityUrl,
  buildOpenMeteoGeocodingUrl,
} from './security';

const airQualityCache = new TtlLruCache<AirQualitySnapshot>({
  maxEntries: 150,
  defaultTtlMs: 5 * 60 * 1000, // 5 minutes
});

const citySearchCache = new TtlLruCache<CityLocation[]>({
  maxEntries: 200,
  defaultTtlMs: 24 * 60 * 60 * 1000, // 24 hours
});

interface OpenMeteoAirQualityResponse {
  current?: {
    time?: string;
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    nitrogen_dioxide?: number;
    ozone?: number;
    sulphur_dioxide?: number;
    carbon_monoxide?: number;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
    us_aqi?: Array<number | null>;
  };
}

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id?: number;
    name?: string;
    admin1?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

function safeFinite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value * 10) / 10)
    : fallback;
}

export async function fetchAirQualityForLocation(
  location: CityLocation,
): Promise<AirQualitySnapshot> {
  const cacheKey = `${location.latitude.toFixed(3)}:${location.longitude.toFixed(3)}`;

  return airQualityCache.getOrFetch(cacheKey, async () => {
    const url = buildOpenMeteoAirQualityUrl(
      location.latitude,
      location.longitude,
    );

    try {
      const response = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) {
        throw new Error(`Open-Meteo returned HTTP ${response.status}`);
      }

      const data = (await response.json()) as OpenMeteoAirQualityResponse;
      const current = data.current;
      if (!current) {
        throw new Error('Missing current air quality telemetry');
      }

      const pm25 = safeFinite(current.pm2_5);
      const pm10 = safeFinite(current.pm10);
      const no2 = safeFinite(current.nitrogen_dioxide);
      const o3 = safeFinite(current.ozone);
      const so2 = safeFinite(current.sulphur_dioxide);
      const co = safeFinite(current.carbon_monoxide);
      const usAqi = Math.min(500, Math.round(safeFinite(current.us_aqi)));
      const indiaAqi = computeIndiaPm25Aqi(pm25);

      const times = data.hourly?.time ?? [];
      const pm25Series = data.hourly?.pm2_5 ?? [];
      const aqiSeries = data.hourly?.us_aqi ?? [];

      const hourly: HourlyForecastPoint[] = times
        .slice(0, 24)
        .map((isoTime, idx) => {
          const hourPm25 = safeFinite(pm25Series[idx], pm25);
          const hourUsAqi = Math.min(
            500,
            Math.round(safeFinite(aqiSeries[idx], usAqi)),
          );
          const hourPart = isoTime.includes('T')
            ? isoTime.split('T')[1]?.slice(0, 5) ?? `${String(idx).padStart(2, '0')}:00`
            : `${String(idx).padStart(2, '0')}:00`;

          return {
            time: isoTime,
            hourLabel: hourPart,
            usAqi: hourUsAqi,
            indiaAqi: computeIndiaPm25Aqi(hourPm25),
            pm25: hourPm25,
          };
        });

      return {
        location,
        timestamp: current.time ?? new Date().toISOString(),
        source: 'live-open-meteo',
        usAqi,
        indiaAqi,
        pollutants: { pm25, pm10, no2, o3, so2, co },
        hourly:
          hourly.length > 0 ? hourly : buildBaselineSnapshot(location).hourly,
      };
    } catch {
      return buildBaselineSnapshot(location);
    }
  });
}

export async function searchCitiesByName(query: string): Promise<CityLocation[]> {
  const normalized = query.trim().toLowerCase();
  return citySearchCache.getOrFetch(normalized, async () => {
    const localMatches = FEATURED_CITIES.filter(
      (city) =>
        city.name.toLowerCase().includes(normalized) ||
        city.region.toLowerCase().includes(normalized) ||
        city.country.toLowerCase().includes(normalized),
    );

    try {
      const url = buildOpenMeteoGeocodingUrl(query);
      const response = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return localMatches;
      }

      const data = (await response.json()) as OpenMeteoGeocodingResponse;
      const remoteCities: CityLocation[] = (data.results ?? [])
        .filter(
          (item): item is Required<Pick<typeof item, 'name' | 'latitude' | 'longitude'>> & typeof item =>
            typeof item.name === 'string' &&
            typeof item.latitude === 'number' &&
            typeof item.longitude === 'number',
        )
        .map((item) => ({
          id: `geo-${item.id ?? `${item.latitude.toFixed(2)}-${item.longitude.toFixed(2)}`}`,
          name: item.name,
          region: item.admin1 ?? '',
          country: item.country ?? '',
          latitude: item.latitude,
          longitude: item.longitude,
        }));

      return remoteCities.length > 0 ? remoteCities : localMatches;
    } catch {
      return localMatches;
    }
  });
}
