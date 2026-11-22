import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEATURED_CITIES } from './src/domain/cities';
import {
  fetchAirQualityForLocation,
  searchCitiesByName,
} from './server/airQualityService';
import {
  GeminiServiceError,
  generateAdvisorReply,
  generateTailoredAirPlan,
} from './server/geminiService';
import {
  aiChatRequestSchema,
  aiPlanRequestSchema,
  airQualityQuerySchema,
  citySearchQuerySchema,
  createRateLimiter,
  securityHeaders,
} from './server/security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '32kb' }));

  const telemetryRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 60,
  });

  const aiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 15,
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      ),
    });
  });

  app.get(
    '/api/air-quality',
    telemetryRateLimiter.middleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = airQualityQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({
            error: 'Invalid location coordinates.',
            details: parsed.error.issues[0]?.message,
          });
          return;
        }

        const { lat, lon, name, region, country, cityId } = parsed.data;
        const matchedFeatured = cityId
          ? FEATURED_CITIES.find((c) => c.id === cityId)
          : undefined;

        const location = matchedFeatured ?? {
          id: cityId ?? `loc-${lat.toFixed(2)}-${lon.toFixed(2)}`,
          name: name ?? 'Selected Location',
          region: region ?? '',
          country: country ?? '',
          latitude: lat,
          longitude: lon,
        };

        const snapshot = await fetchAirQualityForLocation(location);
        res.setHeader('Cache-Control', 'public, max-age=180');
        res.json(snapshot);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    '/api/cities/search',
    telemetryRateLimiter.middleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = citySearchQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid search query.',
          });
          return;
        }

        const results = await searchCitiesByName(parsed.data.q);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.json({ results });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/assistant/plan',
    aiRateLimiter.middleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = aiPlanRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: 'Invalid household profile or air quality payload.',
            details: parsed.error.issues[0]?.message,
          });
          return;
        }

        const plan = await generateTailoredAirPlan(parsed.data);
        res.json(plan);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/assistant/chat',
    aiRateLimiter.middleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = aiChatRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid question payload.',
          });
          return;
        }

        const reply = await generateAdvisorReply(parsed.data);
        res.json(reply);
      } catch (err) {
        next(err);
      }
    },
  );

  // Centralized JSON error handler for API routes
  app.use(
    '/api',
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof GeminiServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }

      if (
        typeof err === 'object' &&
        err !== null &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large'
      ) {
        res.status(413).json({ error: 'Request payload too large.' });
        return;
      }

      res.status(500).json({
        error: 'An unexpected server error occurred. Please try again.',
      });
    },
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Urban Air Quality Assistant listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
