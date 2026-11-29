# Installation & Setup Guide

This guide covers setting up **ATMOS — Urban Air Quality Intelligence** for local development, running automated checks, and building for production.

---

## 1. System Requirements

- **Node.js**: `22.0.0` or newer (recommended: `22.18+` for native TypeScript execution with `npm start`)
- **npm**: `10.x` or newer
- **Internet Access**: Required for live Open-Meteo telemetry, OpenStreetMap map tiles/Overpass park lookup, OSRM routing, and Google Gemini API calls

---

## 2. Clone & Install

```bash
git clone https://github.com/[YOUR-USERNAME]/[YOUR-REPO-NAME].git
cd [YOUR-REPO-NAME]
npm install
```

---

## 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Open `.env` and configure:

```dotenv
GEMINI_API_KEY="your-real-gemini-api-key"
PORT="3000"
NODE_ENV="development"
APP_URL="http://localhost:3000"
```

### Getting a Gemini API Key
1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Create an API key and paste it into `.env` as `GEMINI_API_KEY`.
3. Never commit `.env` (it is already ignored in `.gitignore`).

> **Running Without an API Key**: You can start ATMOS without `GEMINI_API_KEY`. Live air quality, maps, forecasts, cleaner routes, nearby parks, and 30-day Recharts exposure analytics will all function normally. Calling `/api/assistant/plan` or `/api/assistant/chat` will return HTTP `503` with a clear configuration message.

---

## 4. Run Locally (Development Mode)

```bash
npm run dev
```

This starts `server.ts` via `tsx`, binds Express on `http://localhost:3000`, mounts all `/api/*` endpoints, and serves the React frontend via Vite middleware.

Verify server health:

```bash
curl http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "aiConfigured": true
}
```

---

## 5. Run Verification Checks

```bash
# TypeScript strict type-checking
npm run lint

# Domain math, palette, cache & security tests
npm test

# Production Vite bundle build
npm run build
```

---

## 6. Production Build & Execution

Build the optimized client assets into `dist/`:

```bash
npm run build
```

Start the production server:

```bash
NODE_ENV=production PORT=3000 GEMINI_API_KEY="your-key" npx tsx server.ts
```

Or on Node.js `22.18+` with native TypeScript execution:

```bash
NODE_ENV=production PORT=3000 GEMINI_API_KEY="your-key" npm start
```

---

## Troubleshooting

- **Port 3000 already in use**: Set `PORT=3001` in `.env` or run `PORT=3001 npm run dev`.
- **AI Copilot returns HTTP 503**: Confirm `GEMINI_API_KEY` is set in `.env` (not left as `"MY_GEMINI_API_KEY"`) and restart the server.
- **Map tiles fail to load offline**: Leaflet uses OpenStreetMap raster tiles (`tile.openstreetmap.org`), which require outbound internet connectivity.
- **Overpass / OSRM slow response**: Public Overpass and OSRM instances enforce fair-use rate limits; ATMOS automatically caches responses in memory and falls back to regional open-air sectors when Overpass throttles.
