import test from 'node:test';
import assert from 'node:assert/strict';
import { TtlLruCache } from './cache';
import {
  aiChatRequestSchema,
  aiPlanRequestSchema,
  airQualityQuerySchema,
  buildOpenMeteoAirQualityUrl,
  buildOpenMeteoGeocodingUrl,
  createRateLimiter,
  sanitizeText,
} from './security';

test('sanitizeText removes ASCII control characters and enforces max length', () => {
  const dirty = '  New\u0000Delhi\u0007 Winter\u001F Smog  ';
  assert.equal(sanitizeText(dirty, 15), 'NewDelhi Winter');
});

test('airQualityQuerySchema rejects out-of-range coordinates and malformed cityId', () => {
  const valid = airQualityQuerySchema.safeParse({
    lat: '28.6139',
    lon: '77.209',
    cityId: 'new-delhi',
  });
  assert.equal(valid.success, true);

  const invalidLat = airQualityQuerySchema.safeParse({ lat: 120, lon: 77 });
  assert.equal(invalidLat.success, false);

  const injectionId = airQualityQuerySchema.safeParse({
    lat: 28,
    lon: 77,
    cityId: '../etc/passwd',
  });
  assert.equal(injectionId.success, false);
});

test('SSRF-safe URL builders enforce allowlisted Open-Meteo hosts and validate bounds', () => {
  const aqUrl = buildOpenMeteoAirQualityUrl(28.6139, 77.209);
  assert.equal(aqUrl.hostname, 'air-quality-api.open-meteo.com');
  assert.equal(aqUrl.protocol, 'https:');

  assert.throws(() => buildOpenMeteoAirQualityUrl(95, 77), RangeError);

  const geoUrl = buildOpenMeteoGeocodingUrl('New Delhi');
  assert.equal(geoUrl.hostname, 'geocoding-api.open-meteo.com');
  assert.equal(geoUrl.searchParams.get('name'), 'New Delhi');
});

test('aiChatRequestSchema enforces prompt length limits and valid history roles', () => {
  const oversized = aiChatRequestSchema.safeParse({
    question: 'a'.repeat(650),
    history: [],
    context: {
      cityName: 'New Delhi',
      usAqi: 300,
      indiaAqi: 350,
      pm25: 190,
      safeWindowLabel: '14:00-16:00',
      profile: {
        groupScope: 'family',
        householdSize: 4,
        sensitiveGroups: ['children'],
        commuteMode: 'car',
        cookingFuel: 'lpg',
        purifierAccess: 'none',
        outdoorHoursPerDay: 2,
      },
    },
  });
  assert.equal(oversized.success, false);
});

test('aiPlanRequestSchema accepts well-formed household telemetry payloads', () => {
  const parsed = aiPlanRequestSchema.safeParse({
    cityName: 'New Delhi',
    country: 'India',
    usAqi: 312,
    indiaAqi: 360,
    pollutants: { pm25: 198, pm10: 280, no2: 70, o3: 30, so2: 18, co: 1700 },
    safeWindowLabel: '14:00-16:00',
    profile: {
      groupScope: 'family',
      householdSize: 4,
      sensitiveGroups: ['children', 'asthma'],
      commuteMode: 'car',
      cookingFuel: 'lpg',
      purifierAccess: 'none',
      outdoorHoursPerDay: 2,
    },
    communityHouseholds: 50,
  });
  assert.equal(parsed.success, true);
});

test('TtlLruCache expires entries after TTL, evicts LRU beyond capacity, and coalesces concurrent fetches', async () => {
  let clock = 1000;
  const cache = new TtlLruCache<number>({
    maxEntries: 2,
    defaultTtlMs: 500,
    now: () => clock,
  });

  cache.set('a', 1);
  cache.set('b', 2);
  // Touch 'a' so 'b' becomes LRU
  assert.equal(cache.get('a'), 1);
  cache.set('c', 3);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);

  // Advance past TTL
  clock += 600;
  assert.equal(cache.get('a'), undefined);

  // Coalesce concurrent requests
  let fetchCount = 0;
  const fetcher = async () => {
    fetchCount += 1;
    await new Promise((r) => setTimeout(r, 15));
    return 42;
  };

  const [r1, r2, r3] = await Promise.all([
    cache.getOrFetch('shared', fetcher),
    cache.getOrFetch('shared', fetcher),
    cache.getOrFetch('shared', fetcher),
  ]);
  assert.equal(r1, 42);
  assert.equal(r2, 42);
  assert.equal(r3, 42);
  assert.equal(fetchCount, 1);
});

test('createRateLimiter blocks requests past threshold and resets after sliding window', () => {
  let clock = 10_000;
  const limiter = createRateLimiter({
    windowMs: 10_000,
    maxRequests: 2,
    now: () => clock,
  });

  assert.equal(limiter.check('10.0.0.1').allowed, true);
  assert.equal(limiter.check('10.0.0.1').allowed, true);
  const blocked = limiter.check('10.0.0.1');
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  // Separate client unaffected
  assert.equal(limiter.check('10.0.0.2').allowed, true);

  // Window slides forward
  clock += 10_500;
  assert.equal(limiter.check('10.0.0.1').allowed, true);
});

test('buildOpenMeteoMultiPointUrl and buildOsrmRouteUrl enforce allowlists and bounds', async () => {
  const {
    buildOpenMeteoMultiPointUrl,
    buildOsrmRouteUrl,
    routeCompareRequestSchema,
  } = await import('./security');

  const multiUrl = buildOpenMeteoMultiPointUrl([
    { latitude: 28.61, longitude: 77.2 },
    { latitude: 28.65, longitude: 77.25 },
  ]);
  assert.equal(multiUrl.hostname, 'air-quality-api.open-meteo.com');
  assert.throws(() => buildOpenMeteoMultiPointUrl([]), RangeError);

  const osrmUrl = buildOsrmRouteUrl({
    originLat: 28.6139,
    originLon: 77.209,
    destLat: 28.5355,
    destLon: 77.391,
    mode: 'cycling',
  });
  assert.equal(osrmUrl.hostname, 'router.project-osrm.org');
  assert.ok(osrmUrl.pathname.includes('/bike/'));

  const invalidRoute = routeCompareRequestSchema.safeParse({
    originLat: 200,
    originLon: 77,
    destLat: 28,
    destLon: 77,
    mode: 'cycling',
  });
  assert.equal(invalidRoute.success, false);
});
