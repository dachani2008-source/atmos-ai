# Installation & Setup Guide

This guide covers setting up **ATMOS — Urban Air Quality Intelligence** for local development, running automated checks, inspecting CI, and building for production.

---

## 1. System Requirements

- **Node.js**: `22.x` or newer (tested on `v22.23.5`; Node `22.18+` supports native `.ts` execution via `npm start`)
- **Package Manager**:
  - **Bun** `1.x` (recommended — installs exact locked versions from `bun.lock`)
  - **npm** `10.x` (supported using `--legacy-peer-deps`; see note in Section 2)
- **Internet Access**: Required for live Open-Meteo telemetry, OpenStreetMap tiles/Overpass park discovery, OSRM routing, Google Fonts, and Google Gemini API calls

---

## 2. Clone & Install

```bash
git clone https://github.com/dachani2008-source/intelligent-aqi.git
cd intelligent-aqi
```

Install dependencies matching the committed `bun.lock` lockfile:

```bash
bun install --frozen-lockfile
```

> **Installing with npm**: `vite@^8.3.0` declares `peerOptional esbuild@"^0.27.0 || ^0.28.0"`, while `package.json` currently keeps `esbuild@^0.25.0` in `devDependencies`. Because npm 10 enforces strict peer resolution by default, install with:
> ```bash
> npm install --legacy-peer-deps
> ```

---

## 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env`:

```dotenv
GEMINI_API_KEY="your-real-gemini-api-key"
PORT="3000"
NODE_ENV="development"
APP_URL="http://localhost:3000"
```

### Getting a Gemini API Key
1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Create an API key and paste it into `.env` as `GEMINI_API_KEY`.
3. Never commit `.env` (it is ignored in `.gitignore`).

> **Running Without an API Key**: Live air quality, geospatial maps, forecasts, cleaner routes, nearby parks, and Recharts analytics all function without `GEMINI_API_KEY`. Calling `/api/assistant/plan` or `/api/assistant/chat` without a key returns HTTP `503` with a clear setup message.

---

## 4. Run Locally (Development Mode)

```bash
npm run dev
```

This runs `tsx server.ts`, binds Express on `http://localhost:3000`, mounts all `/api/*` endpoints, and serves the React frontend via Vite middleware.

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

All commands match `package.json` scripts:

```bash
# Strict TypeScript type-checking (tsc --noEmit)
npm run lint

# Domain math, palette, cache & security tests (21 tests)
npm test

# Production Vite bundle check
npm run build
```

---

## 6. Inspecting GitHub Actions CI

Every push and pull request to `main` triggers [`.github/workflows/ci.yml`](../.github/workflows/ci.yml):

1. Open https://github.com/dachani2008-source/intelligent-aqi/actions.
2. Select the **CI** workflow from the left sidebar.
3. Click any run to view the `Typecheck, Test & Build (Node 22)` job logs (`bun install --frozen-lockfile`, `npm run lint`, `npm test`, `npm run build`).

---

## 7. Production Build & Execution

Build the optimized client bundle into `dist/`:

```bash
npm run build
```

Start the production server on Node.js `22.18+`:

```bash
NODE_ENV=production PORT=3000 GEMINI_API_KEY="your-key" npm start
```

Or on Node.js `22.0 – 22.17`:

```bash
NODE_ENV=production PORT=3000 GEMINI_API_KEY="your-key" npx tsx server.ts
```

---

## Troubleshooting

- **Port 3000 already in use**: Set `PORT=3001` in `.env` or run `PORT=3001 npm run dev`.
- **AI Copilot returns HTTP 503**: Confirm `GEMINI_API_KEY` is set in `.env` (not left as `"MY_GEMINI_API_KEY"`) and restart the server.
- **`npm audit` returns `ENOLOCK`**: The repository commits `bun.lock` rather than `package-lock.json`. Run `bun audit` for lockfile-verified dependency security checks.
- **Map tiles fail offline**: Leaflet loads OpenStreetMap raster tiles (`tile.openstreetmap.org`), requiring outbound internet access.
- **Overpass / OSRM slow response**: Public Overpass and OSRM instances enforce fair-use rate limits; ATMOS caches responses in memory and falls back to regional open-air sectors when Overpass throttles.
