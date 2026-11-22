import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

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
    safeWindowLabel: z
      .string()
      .trim()
      .max(40)
      .transform((v) => sanitizeText(v, 40)),
    profile: householdProfileSchema,
  }),
});

/**
 * SSRF-safe allowlisted URL builder for Open-Meteo Air Quality API.
 */
export function buildOpenMeteoAirQualityUrl(
  latitude: number,
  longitude: number,
): URL {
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

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set(
    'current',
    'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide',
  );
  url.searchParams.set('hourly', 'pm2_5,us_aqi');
  url.searchParams.set('forecast_days', '1');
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
