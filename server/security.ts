import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { RouteTravelMode } from '../src/domain/types';

/**
 * Strips ASCII control characters (except common whitespace) and trims user text.
 */
export function sanitizeText(value: string, maxLength: number): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLength);
}

const finiteNumber = (min: number, max: number) =>
  z.coerce.number().finite().min(min).max(max);

export const airQualityQuerySchema = z.object({
  lat: finiteNumber(-90, 90),
  lon: finiteNumber(-180, 180),
  name: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? sanitizeText(v, 80) : undefined)),
  region: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? sanitizeText(v, 80) : undefined)),
  country: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? sanitizeText(v, 80) : undefined)),
  cityId: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
});

export const regionalGridQuerySchema = z.object({
  lat: finiteNumber(-90, 90),
  lon: finiteNumber(-180, 180),
  name: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? sanitizeText(v, 80) : 'City')),
});

export const routeCompareRequestSchema = z.object({
  originLat: finiteNumber(-90, 90),
  originLon: finiteNumber(-180, 180),
  destLat: finiteNumber(-90, 90),
  destLon: finiteNumber(-180, 180),
  mode: z.enum(['cycling', 'foot', 'driving']).default('cycling'),
});

export const citySearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, 'Search query must be at least 2 characters.')
    .max(80, 'Search query is too long.')
    .transform((v) => sanitizeText(v, 80)),
});

export const householdProfileSchema = z.object({
  groupScope: z.enum(['individual', 'family', 'community']),
  householdSize: z.number().int().min(1).max(20),
  sensitiveGroups: z
    .array(z.enum(['children', 'elderly', 'asthma', 'pregnant']))
    .max(4),
  commuteMode: z.enum([
    'car',
    'two-wheeler',
    'public-transit',
    'walk-cycle',
    'remote',
  ]),
  cookingFuel: z.enum(['lpg', 'induction-electric', 'biomass-wood', 'mixed']),
  purifierAccess: z.enum(['hepa', 'diy-fan', 'none']),
  outdoorHoursPerDay: z.number().min(0).max(16),
});

export const pollutantsSchema = z.object({
  pm25: z.number().finite().min(0).max(2000),
  pm10: z.number().finite().min(0).max(3000),
  no2: z.number().finite().min(0).max(2000),
  o3: z.number().finite().min(0).max(2000),
  so2: z.number().finite().min(0).max(2000),
  co: z.number().finite().min(0).max(50000),
});

export const aiPlanRequestSchema = z.object({
  cityName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .transform((v) => sanitizeText(v, 80)),
  country: z
    .string()
    .trim()
    .max(80)
    .default('')
    .transform((v) => sanitizeText(v, 80)),
  usAqi: z.number().finite().min(0).max(500),
  indiaAqi: z.number().finite().min(0).max(500),
  pollutants: pollutantsSchema,
  safeWindowLabel: z
    .string()
    .trim()
    .max(40)
    .transform((v) => sanitizeText(v, 40)),
  profile: householdProfileSchema,
  communityHouseholds: z.number().int().min(1).max(1000).default(25),
});

export const aiChatRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, 'Please enter a question.')
    .max(600, 'Question must be under 600 characters.')
    .transform((v) => sanitizeText(v, 600)),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z
          .string()
          .trim()
          .min(1)
          .max(1500)
          .transform((v) => sanitizeText(v, 1500)),
      }),
    )
    .max(8)
    .default([]),
  context: z.object({
    cityName: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .transform((v) => sanitizeText(v, 80)),
    usAqi: z.number().finite().min(0).max(500),
    indiaAqi: z.number().finite().min(0).max(500),
    pm25: z.number().finite().min(0).max(2000),
    pm10: z.number().finite().min(0).max(3000).optional(),
    no2: z.number().finite().min(0).max(2000).optional(),
    o3: z.number().finite().min(0).max(2000).optional(),
    windSpeedKmh: z.number().finite().min(0).max(250).optional(),
    source: z.string().trim().max(40).optional(),
    safeWindowLabel: z
      .string()
      .trim()
      .max(40)
      .transform((v) => sanitizeText(v, 40)),
    cleanerNearbySummary: z
      .string()
      .trim()
      .max(200)
      .optional()
      .transform((v) => (v ? sanitizeText(v, 200) : undefined)),
    profile: householdProfileSchema,
  }),
});

function assertValidCoordinates(latitude: number, longitude: number): void {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new RangeError('Coordinates out of valid geographic bounds');
  }
}

/**
 * SSRF-safe allowlisted URL builder for Open-Meteo Air Quality API
 * (includes 3 past days + 4 forecast days for real 7-day trend analytics).
 */
export function buildOpenMeteoAirQualityUrl(
  latitude: number,
  longitude: number,
): URL {
  assertValidCoordinates(latitude, longitude);

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set(
    'current',
    'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide',
  );
  url.searchParams.set('hourly', 'pm2_5,pm10,us_aqi');
  url.searchParams.set('past_days', '3');
  url.searchParams.set('forecast_days', '4');
  url.searchParams.set('timezone', 'auto');
  return url;
}

/**
 * SSRF-safe allowlisted URL builder for batched multi-coordinate Open-Meteo AQI queries.
 */
export function buildOpenMeteoMultiPointUrl(
  coordinates: ReadonlyArray<{ latitude: number; longitude: number }>,
): URL {
  if (coordinates.length === 0 || coordinates.length > 16) {
    throw new RangeError('Multi-point query requires 1 to 16 coordinate pairs');
  }
  for (const pt of coordinates) {
    assertValidCoordinates(pt.latitude, pt.longitude);
  }

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set(
    'latitude',
    coordinates.map((c) => c.latitude.toFixed(4)).join(','),
  );
  url.searchParams.set(
    'longitude',
    coordinates.map((c) => c.longitude.toFixed(4)).join(','),
  );
  url.searchParams.set(
    'current',
    'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',
  );
  url.searchParams.set('timezone', 'auto');
  return url;
}

/**
 * SSRF-safe allowlisted URL builder for Open-Meteo Weather telemetry.
 */
export function buildOpenMeteoWeatherUrl(
  latitude: number,
  longitude: number,
): URL {
  assertValidCoordinates(latitude, longitude);
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
  );
  url.searchParams.set('timezone', 'auto');
  return url;
}

/**
 * SSRF-safe allowlisted URL builder for Open-Meteo Geocoding API.
 */
export function buildOpenMeteoGeocodingUrl(query: string): URL {
  const safeQuery = sanitizeText(query, 80);
  if (safeQuery.length < 2) {
    throw new RangeError('City search query must be at least 2 characters');
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', safeQuery);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  return url;
}

/**
 * SSRF-safe allowlisted URL builder for public OSRM routing alternatives.
 */
export function buildOsrmRouteUrl(params: {
  originLat: number;
  originLon: number;
  destLat: number;
  destLon: number;
  mode: RouteTravelMode;
}): URL {
  assertValidCoordinates(params.originLat, params.originLon);
  assertValidCoordinates(params.destLat, params.destLon);

  const profileMap: Record<RouteTravelMode, string> = {
    driving: 'driving',
    cycling: 'bike',
    foot: 'foot',
  };
  const osrmProfile = profileMap[params.mode];
  const coordPath = `${params.originLon.toFixed(5)},${params.originLat.toFixed(5)};${params.destLon.toFixed(5)},${params.destLat.toFixed(5)}`;
  const url = new URL(
    `https://router.project-osrm.org/route/v1/${osrmProfile}/${coordPath}`,
  );
  url.searchParams.set('alternatives', '3');
  url.searchParams.set('overview', 'simplified');
  url.searchParams.set('geometries', 'geojson');
  return url;
}

interface RateBucket {
  timestamps: number[];
}

/**
 * Sliding-window per-IP rate limiter with bounded bucket storage to prevent
 * abuse and unbounded memory growth.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxTrackedClients?: number;
  now?: () => number;
}) {
  const buckets = new Map<string, RateBucket>();
  const windowMs = Math.max(1000, options.windowMs);
  const maxRequests = Math.max(1, options.maxRequests);
  const maxTrackedClients = Math.max(10, options.maxTrackedClients ?? 2000);
  const now = options.now ?? (() => Date.now());

  const check = (clientKey: string): { allowed: boolean; retryAfterSec: number } => {
    const currentTime = now();
    const cutoff = currentTime - windowMs;

    let bucket = buckets.get(clientKey);
    if (!bucket) {
      if (buckets.size >= maxTrackedClients) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
      bucket = { timestamps: [] };
      buckets.set(clientKey, bucket);
    }

    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= maxRequests) {
      const oldestInWindow = bucket.timestamps[0] ?? currentTime;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldestInWindow + windowMs - currentTime) / 1000),
      );
      return { allowed: false, retryAfterSec };
    }

    bucket.timestamps.push(currentTime);
    return { allowed: true, retryAfterSec: 0 };
  };

  const middleware = (req: Request, res: Response, next: NextFunction): void => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp =
      typeof forwarded === 'string'
        ? forwarded.split(',')[0]?.trim()
        : req.ip || req.socket.remoteAddress || 'unknown';

    const result = check(rawIp || 'unknown');
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please pause briefly before trying again.',
        retryAfterSec: result.retryAfterSec,
      });
      return;
    }

    next();
  };

  return { check, middleware };
}

/**
 * Sets baseline browser security headers compatible with embedded preview iframes.
 */
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), payment=(), usb=()',
  );
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
}
