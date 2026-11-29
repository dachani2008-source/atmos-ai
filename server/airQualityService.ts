import {
  calculateRouteInhaledUg,
  computeIndiaPm25Aqi,
  haversineDistanceKm,
} from '../src/domain/aqi';
import { buildBaselineSnapshot, FEATURED_CITIES } from '../src/domain/cities';
import type {
  AirQualitySnapshot,
  CityLocation,
  CleanAirPlace,
  DailyForecastPoint,
  HourlyForecastPoint,
  MapStationPoint,
  RouteOption,
  RouteTravelMode,
  WeatherSnapshot,
} from '../src/domain/types';
import { TtlLruCache } from './cache';
import {
  buildOpenMeteoAirQualityUrl,
  buildOpenMeteoGeocodingUrl,
  buildOpenMeteoMultiPointUrl,
  buildOpenMeteoWeatherUrl,
  buildOsrmRouteUrl,
} from './security';

const airQualityCache = new TtlLruCache<AirQualitySnapshot>({
  maxEntries: 150,
  defaultTtlMs: 5 * 60 * 1000,
});

const citySearchCache = new TtlLruCache<CityLocation[]>({
  maxEntries: 200,
  defaultTtlMs: 24 * 60 * 60 * 1000,
});

const regionalGridCache = new TtlLruCache<MapStationPoint[]>({
  maxEntries: 100,
  defaultTtlMs: 5 * 60 * 1000,
});

const cleanPlacesCache = new TtlLruCache<CleanAirPlace[]>({
  maxEntries: 100,
  defaultTtlMs: 10 * 60 * 1000,
});

const routeCache = new TtlLruCache<RouteOption[]>({
  maxEntries: 80,
  defaultTtlMs: 5 * 60 * 1000,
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
    pm10?: Array<number | null>;
    us_aqi?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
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

interface OsrmResponse {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: {
      coordinates?: Array<[number, number]>; // [lon, lat]
    };
  }>;
}

interface OverpassResponse {
  elements?: Array<{
    id: number;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags?: { name?: string; leisure?: string; boundary?: string };
  }>;
}

function safeFinite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value * 10) / 10)
    : fallback;
}

function buildDailySeriesFromHourly(
  times: string[],
  pm25Series: Array<number | null>,
  pm10Series: Array<number | null>,
  aqiSeries: Array<number | null>,
  todayDateStr: string,
): DailyForecastPoint[] {
  const byDate = new Map<
    string,
    { pm25: number[]; pm10: number[]; aqi: number[] }
  >();

  for (let i = 0; i < times.length; i++) {
    const dateKey = times[i]?.slice(0, 10);
    if (!dateKey) continue;
    let bucket = byDate.get(dateKey);
    if (!bucket) {
      bucket = { pm25: [], pm10: [], aqi: [] };
      byDate.set(dateKey, bucket);
    }
    const p25 = pm25Series[i];
    const p10 = pm10Series[i];
    const aqi = aqiSeries[i];
    if (typeof p25 === 'number' && Number.isFinite(p25)) bucket.pm25.push(p25);
    if (typeof p10 === 'number' && Number.isFinite(p10)) bucket.pm10.push(p10);
    if (typeof aqi === 'number' && Number.isFinite(aqi)) bucket.aqi.push(aqi);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const entries = Array.from(byDate.entries()).slice(0, 7);

  return entries.map(([dateKey, bucket]) => {
    const avgPm25 =
      bucket.pm25.length > 0
        ? Math.round(
            (bucket.pm25.reduce((s, v) => s + v, 0) / bucket.pm25.length) * 10,
          ) / 10
        : 0;
    const avgPm10 =
      bucket.pm10.length > 0
        ? Math.round(
            (bucket.pm10.reduce((s, v) => s + v, 0) / bucket.pm10.length) * 10,
          ) / 10
        : avgPm25;
    const avgUsAqi =
      bucket.aqi.length > 0
        ? Math.round(
            bucket.aqi.reduce((s, v) => s + v, 0) / bucket.aqi.length,
          )
        : 0;
    const peakUsAqi =
      bucket.aqi.length > 0 ? Math.round(Math.max(...bucket.aqi)) : avgUsAqi;

    const parsedDate = new Date(`${dateKey}T12:00:00Z`);
    const dayLabel =
      dateKey === todayDateStr
        ? 'Today'
        : dayNames[parsedDate.getUTCDay()] ?? dateKey.slice(5);

    return {
      date: dateKey,
      dayLabel,
      avgUsAqi,
      avgIndiaAqi: computeIndiaPm25Aqi(avgPm25),
      peakUsAqi,
      avgPm25,
      avgPm10,
      isForecast: dateKey > todayDateStr,
    };
  });
}

async function fetchWeatherForCoords(
  latitude: number,
  longitude: number,
): Promise<WeatherSnapshot | undefined> {
  try {
    const weatherUrl = buildOpenMeteoWeatherUrl(latitude, longitude);
    const res = await fetch(weatherUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as OpenMeteoWeatherResponse;
    if (!data.current) return undefined;
    return {
      temperatureC:
        typeof data.current.temperature_2m === 'number'
          ? Math.round(data.current.temperature_2m * 10) / 10
          : 20,
      humidityPct: Math.round(safeFinite(data.current.relative_humidity_2m, 50)),
      windSpeedKmh: safeFinite(data.current.wind_speed_10m, 8),
      windDirectionDeg: Math.round(
        safeFinite(data.current.wind_direction_10m, 0),
      ),
      isLive: true,
    };
  } catch {
    return undefined;
  }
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
      const [aqRes, weather] = await Promise.all([
        fetch(url.toString(), {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6500),
        }),
        fetchWeatherForCoords(location.latitude, location.longitude),
      ]);

      if (!aqRes.ok) {
        throw new Error(`Open-Meteo returned HTTP ${aqRes.status}`);
      }

      const data = (await aqRes.json()) as OpenMeteoAirQualityResponse;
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
      const pm10Series = data.hourly?.pm10 ?? [];
      const aqiSeries = data.hourly?.us_aqi ?? [];

      const currentTimeStr = current.time ?? new Date().toISOString().slice(0, 16);
      const todayDateStr = currentTimeStr.slice(0, 10);

      // Slice upcoming 24 hours starting near current local hour
      let startIdx = times.findIndex((t) => t >= currentTimeStr.slice(0, 13));
      if (startIdx < 0) startIdx = Math.max(0, times.length - 24);
      const upcomingSlice = times.slice(startIdx, startIdx + 24);

      const hourly: HourlyForecastPoint[] = upcomingSlice.map((isoTime, offset) => {
        const idx = startIdx + offset;
        const hourPm25 = safeFinite(pm25Series[idx], pm25);
        const hourPm10 = safeFinite(pm10Series[idx], pm10);
        const hourUsAqi = Math.min(
          500,
          Math.round(safeFinite(aqiSeries[idx], usAqi)),
        );
        const hourPart = isoTime.includes('T')
          ? isoTime.split('T')[1]?.slice(0, 5) ??
            `${String(offset).padStart(2, '0')}:00`
          : `${String(offset).padStart(2, '0')}:00`;

        return {
          time: isoTime,
          hourLabel: hourPart,
          usAqi: hourUsAqi,
          indiaAqi: computeIndiaPm25Aqi(hourPm25),
          pm25: hourPm25,
          pm10: hourPm10,
        };
      });

      const daily = buildDailySeriesFromHourly(
        times,
        pm25Series,
        pm10Series,
        aqiSeries,
        todayDateStr,
      );

      return {
        location,
        timestamp: current.time ?? new Date().toISOString(),
        source: 'live-open-meteo',
        usAqi,
        indiaAqi,
        pollutants: { pm25, pm10, no2, o3, so2, co },
        weather,
        hourly:
          hourly.length > 0 ? hourly : buildBaselineSnapshot(location).hourly,
        daily: daily.length > 0 ? daily : undefined,
      };
    } catch {
      return buildBaselineSnapshot(location);
    }
  });
}

/**
 * Fetches real live Open-Meteo readings across 9 geospatial sectors around
 * the active city in a single batched multi-coordinate request.
 */
export async function fetchRegionalGrid(
  latitude: number,
  longitude: number,
  cityName: string,
): Promise<MapStationPoint[]> {
  const cacheKey = `grid:${latitude.toFixed(2)}:${longitude.toFixed(2)}`;

  return regionalGridCache.getOrFetch(cacheKey, async () => {
    const sectors: Array<{
      id: string;
      name: string;
      sector: string;
      dLat: number;
      dLon: number;
    }> = [
      { id: 'center', name: `${cityName} Central`, sector: 'Core Urban', dLat: 0, dLon: 0 },
      { id: 'north', name: `${cityName} North Ridge`, sector: 'North', dLat: 0.085, dLon: 0.01 },
      { id: 'ne', name: `${cityName} Northeast`, sector: 'Northeast', dLat: 0.065, dLon: 0.075 },
      { id: 'east', name: `${cityName} East Corridor`, sector: 'East', dLat: -0.005, dLon: 0.095 },
      { id: 'se', name: `${cityName} Southeast`, sector: 'Southeast', dLat: -0.07, dLon: 0.07 },
      { id: 'south', name: `${cityName} South Parkland`, sector: 'South', dLat: -0.085, dLon: -0.01 },
      { id: 'sw', name: `${cityName} Southwest`, sector: 'Southwest', dLat: -0.065, dLon: -0.08 },
      { id: 'west', name: `${cityName} West Ring`, sector: 'West', dLat: 0.008, dLon: -0.095 },
      { id: 'nw', name: `${cityName} Northwest`, sector: 'Northwest', dLat: 0.072, dLon: -0.072 },
    ];

    const coords = sectors.map((s) => ({
      latitude: Math.max(-89.5, Math.min(89.5, latitude + s.dLat)),
      longitude: Math.max(-179.5, Math.min(179.5, longitude + s.dLon)),
    }));

    try {
      const url = buildOpenMeteoMultiPointUrl(coords);
      const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) {
        throw new Error(`Multi-point AQI HTTP ${res.status}`);
      }

      const raw = (await res.json()) as
        | OpenMeteoAirQualityResponse[]
        | OpenMeteoAirQualityResponse;
      const items = Array.isArray(raw) ? raw : [raw];

      return sectors.map((s, idx) => {
        const current = items[idx]?.current;
        const pm25 = safeFinite(current?.pm2_5);
        const pm10 = safeFinite(current?.pm10);
        const no2 = safeFinite(current?.nitrogen_dioxide);
        const o3 = safeFinite(current?.ozone);
        const usAqi = Math.min(500, Math.round(safeFinite(current?.us_aqi)));

        return {
          id: s.id,
          name: s.name,
          sector: s.sector,
          latitude: coords[idx].latitude,
          longitude: coords[idx].longitude,
          usAqi,
          indiaAqi: computeIndiaPm25Aqi(pm25),
          pm25,
          pm10,
          no2,
          o3,
          distanceKm: haversineDistanceKm(
            latitude,
            longitude,
            coords[idx].latitude,
            coords[idx].longitude,
          ),
          source: 'live-open-meteo',
        };
      });
    } catch {
      return [];
    }
  });
}

/**
 * Discovers real nearby parks & green spaces via OpenStreetMap Overpass API
 * (with fallback to regional green-belt coordinates) and attaches live
 * Open-Meteo AQI measurements for each exact coordinate.
 */
export async function fetchNearbyCleanPlaces(
  latitude: number,
  longitude: number,
  cityName: string,
): Promise<CleanAirPlace[]> {
  const cacheKey = `places:${latitude.toFixed(2)}:${longitude.toFixed(2)}`;

  return cleanPlacesCache.getOrFetch(cacheKey, async () => {
    let candidates: Array<{
      id: string;
      name: string;
      kind: string;
      latitude: number;
      longitude: number;
    }> = [];

    try {
      const query = `[out:json][timeout:4];(node["leisure"~"park|garden|nature_reserve"]["name"](around:12000,${latitude.toFixed(4)},${longitude.toFixed(4)});way["leisure"~"park|nature_reserve"]["name"](around:12000,${latitude.toFixed(4)},${longitude.toFixed(4)}););out center 10;`;
      const overpassRes = await fetch(
        'https://overpass-api.de/api/interpreter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(4200),
        },
      );

      if (overpassRes.ok) {
        const data = (await overpassRes.json()) as OverpassResponse;
        const seen = new Set<string>();
        for (const el of data.elements ?? []) {
          const name = el.tags?.name?.trim();
          const ptLat = el.lat ?? el.center?.lat;
          const ptLon = el.lon ?? el.center?.lon;
          if (!name || typeof ptLat !== 'number' || typeof ptLon !== 'number') {
            continue;
          }
          const key = name.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);

          const rawKind = el.tags?.leisure ?? 'park';
          const kind =
            rawKind === 'nature_reserve'
              ? 'Nature Reserve'
              : rawKind === 'garden'
                ? 'Botanical Garden'
                : 'Urban Park';

          candidates.push({
            id: `osm-${el.id}`,
            name,
            kind,
            latitude: ptLat,
            longitude: ptLon,
          });
          if (candidates.length >= 6) break;
        }
      }
    } catch {
      // Overpass API occasionally throttles; fall back to regional open-air sectors
    }

    if (candidates.length === 0) {
      candidates = [
        {
          id: 'belt-n',
          name: `${cityName} Northern Green Belt`,
          kind: 'Open-Air Sector',
          latitude: Math.max(-89, Math.min(89, latitude + 0.09)),
          longitude: Math.max(-179, Math.min(179, longitude + 0.02)),
        },
        {
          id: 'belt-s',
          name: `${cityName} Southern Parkland`,
          kind: 'Open-Air Sector',
          latitude: Math.max(-89, Math.min(89, latitude - 0.095)),
          longitude: Math.max(-179, Math.min(179, longitude - 0.015)),
        },
        {
          id: 'belt-e',
          name: `${cityName} Eastern Outskirts`,
          kind: 'Suburban Airshed',
          latitude: Math.max(-89, Math.min(89, latitude + 0.015)),
          longitude: Math.max(-179, Math.min(179, longitude + 0.11)),
        },
        {
          id: 'belt-w',
          name: `${cityName} Western Ridge`,
          kind: 'Suburban Airshed',
          latitude: Math.max(-89, Math.min(89, latitude - 0.01)),
          longitude: Math.max(-179, Math.min(179, longitude - 0.105)),
        },
      ];
    }

    try {
      const aqUrl = buildOpenMeteoMultiPointUrl(candidates);
      const aqRes = await fetch(aqUrl.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5500),
      });
      if (!aqRes.ok) {
        return [];
      }
      const raw = (await aqRes.json()) as
        | OpenMeteoAirQualityResponse[]
        | OpenMeteoAirQualityResponse;
      const items = Array.isArray(raw) ? raw : [raw];

      return candidates
        .map((place, idx) => {
          const current = items[idx]?.current;
          const pm25 = safeFinite(current?.pm2_5);
          const usAqi = Math.min(500, Math.round(safeFinite(current?.us_aqi)));
          const indiaAqi = computeIndiaPm25Aqi(pm25);

          return {
            ...place,
            distanceKm: haversineDistanceKm(
              latitude,
              longitude,
              place.latitude,
              place.longitude,
            ),
            usAqi,
            indiaAqi,
            pm25,
            bestTimeWindow:
              pm25 <= 35 ? '09:00 – 17:00' : '13:00 – 16:00 (Peak mixing)',
            source: 'live-open-meteo' as const,
          };
        })
        .sort((a, b) => a.pm25 - b.pm25 || a.distanceKm - b.distanceKm);
    } catch {
      return [];
    }
  });
}

/**
 * Compares real street-network route alternatives from OSRM and samples live
 * Open-Meteo PM2.5 along each route's coordinates to estimate exposure differences.
 */
export async function fetchCleanerRoutes(params: {
  originLat: number;
  originLon: number;
  destLat: number;
  destLon: number;
  mode: RouteTravelMode;
}): Promise<RouteOption[]> {
  const distanceKm = haversineDistanceKm(
    params.originLat,
    params.originLon,
    params.destLat,
    params.destLon,
  );
  if (distanceKm > 120) {
    throw new Error(
      'Destination is over 120 km away. Please pick a destination within the same metro region.',
    );
  }
  if (distanceKm < 0.2) {
    throw new Error('Destination is too close to the origin to compare routes.');
  }

  const cacheKey = `route:${params.mode}:${params.originLat.toFixed(3)},${params.originLon.toFixed(3)}->${params.destLat.toFixed(3)},${params.destLon.toFixed(3)}`;

  return routeCache.getOrFetch(cacheKey, async () => {
    const osrmUrl = buildOsrmRouteUrl(params);
    const osrmRes = await fetch(osrmUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!osrmRes.ok) {
      throw new Error('Live street routing service is temporarily unavailable.');
    }

    const osrmData = (await osrmRes.json()) as OsrmResponse;
    const rawRoutes = (osrmData.routes ?? []).slice(0, 3);
    if (rawRoutes.length === 0) {
      throw new Error('No drivable or walkable routes found between those locations.');
    }

    // Collect 3 real coordinate samples per route (start-quarter, midpoint, end-quarter)
    const sampleCoords: Array<{ latitude: number; longitude: number }> = [];
    const routeSampleSlices: Array<{ start: number; count: number }> = [];

    for (const route of rawRoutes) {
      const geoCoords = route.geometry?.coordinates ?? [];
      const start = sampleCoords.length;
      if (geoCoords.length >= 3) {
        const indices = [
          Math.floor(geoCoords.length * 0.25),
          Math.floor(geoCoords.length * 0.5),
          Math.floor(geoCoords.length * 0.75),
        ];
        for (const i of indices) {
          const [lon, lat] = geoCoords[i];
          sampleCoords.push({ latitude: lat, longitude: lon });
        }
      } else {
        sampleCoords.push({
          latitude: (params.originLat + params.destLat) / 2,
          longitude: (params.originLon + params.destLon) / 2,
        });
      }
      routeSampleSlices.push({ start, count: sampleCoords.length - start });
    }

    const aqUrl = buildOpenMeteoMultiPointUrl(sampleCoords);
    const aqRes = await fetch(aqUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!aqRes.ok) {
      throw new Error('Could not sample live air quality along route corridors.');
    }

    const rawAq = (await aqRes.json()) as
      | OpenMeteoAirQualityResponse[]
      | OpenMeteoAirQualityResponse;
    const aqItems = Array.isArray(rawAq) ? rawAq : [rawAq];

    const computed = rawRoutes.map((route, idx) => {
      const slice = routeSampleSlices[idx];
      const samples = aqItems.slice(slice.start, slice.start + slice.count);
      const pm25Values = samples.map((s) => safeFinite(s.current?.pm2_5));
      const aqiValues = samples.map((s) => safeFinite(s.current?.us_aqi));

      const avgPm25 =
        pm25Values.length > 0
          ? Math.round(
              (pm25Values.reduce((sum, v) => sum + v, 0) / pm25Values.length) *
                10,
            ) / 10
          : 0;
      const avgUsAqi =
        aqiValues.length > 0
          ? Math.round(
              aqiValues.reduce((sum, v) => sum + v, 0) / aqiValues.length,
            )
          : 0;
      const routeDistKm = Math.round((route.distance / 1000) * 10) / 10;
      const durationMin = Math.max(1, Math.round(route.duration / 60));
      const estimatedInhaledUg = calculateRouteInhaledUg({
        avgPm25,
        durationMin,
        mode: params.mode,
      });

      const coordinates: Array<[number, number]> = (
        route.geometry?.coordinates ?? []
      ).map(([lon, lat]) => [lat, lon]);

      return {
        id: `route-${idx + 1}`,
        label: idx === 0 ? 'Primary Corridor' : `Alternative Corridor ${idx}`,
        distanceKm: routeDistKm,
        durationMin,
        avgPm25,
        avgUsAqi,
        avgIndiaAqi: computeIndiaPm25Aqi(avgPm25),
        estimatedInhaledUg,
        coordinates,
        dataProvenance: 'live-osrm-open-meteo' as const,
      };
    });

    const maxExposure = Math.max(...computed.map((r) => r.estimatedInhaledUg), 0.1);
    const sortedByExposure = [...computed].sort(
      (a, b) => a.estimatedInhaledUg - b.estimatedInhaledUg,
    );

    return sortedByExposure.map((route, rank) => {
      const deltaPct = Math.round(
        ((route.estimatedInhaledUg - maxExposure) / maxExposure) * 100,
      );
      const tier: RouteOption['tier'] =
        rank === 0
          ? 'cleanest'
          : rank === sortedByExposure.length - 1 && sortedByExposure.length > 2
            ? 'high'
            : 'moderate';

      return {
        ...route,
        label:
          rank === 0
            ? 'Cleanest Air Corridor'
            : rank === 1
              ? 'Balanced Corridor'
              : 'Higher-Exposure Corridor',
        tier,
        exposureDeltaPct: deltaPct,
      };
    });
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
