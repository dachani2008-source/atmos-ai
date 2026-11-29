# ATMOS — Urban Air Quality Intelligence

**Making clean-air intelligence accessible to everyone.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg)](tsconfig.json)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933.svg)](package.json)

ATMOS is an open-source, AI-powered urban air-quality intelligence platform built to help individuals, families, and urban communities navigate severe winter smog and everyday air pollution. It combines real-time multi-point atmospheric telemetry, cleaner route analysis, accessible 6-tier AQI visualizations (including a Deuteranopia colorblind-safe mode), 30-day exposure reduction analytics, and a context-aware Gemini environmental copilot.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Problem Statement](#problem-statement)
3. [Key Features](#key-features)
4. [Implemented vs. Planned Capabilities](#implemented-vs-planned-capabilities)
5. [Screenshots & UI Preview](#screenshots--ui-preview)
6. [System Architecture](#system-architecture)
7. [Tech Stack](#tech-stack)
8. [Prerequisites](#prerequisites)
9. [Quick Start & Local Installation](#quick-start--local-installation)
10. [Environment Variables](#environment-variables)
11. [Available Scripts & Testing](#available-scripts--testing)
12. [API Overview](#api-overview)
13. [Data Sources & Modeling Transparency](#data-sources--modeling-transparency)
14. [Accessibility & Inclusive Design](#accessibility--inclusive-design)
15. [Security Architecture](#security-architecture)
16. [Deployment Guide](#deployment-guide)
17. [Roadmap](#roadmap)
18. [Contributing](#contributing)
19. [Third-Party Licenses & Attribution](#third-party-licenses--attribution)
20. [License](#license)

---

## Project Overview

Urban residents frequently check a single city-wide AQI number without knowing:

- **When** to safely ventilate their home or exercise outdoors.
- **Which** nearby parks or street corridors have lower particulate exposure right now.
- **How much** their daily household actions (HEPA/Corsi-Rosenthal filtration, midday ventilation timing, lower-emission commuting) actually cut inhaled PM2.5 and weekly CO₂e.
- **What** concrete precautions apply to children, older adults, or people with asthma.

ATMOS turns raw environmental data into actionable, household-tailored decisions through a dark-first spatial interface and a server-proxied Gemini AI environmental analyst.

---

## Problem Statement

Winter temperature inversions, vehicle exhaust, biomass burning, and stagnant urban airsheds expose billions of urban residents to hazardous PM2.5 and NO₂ spikes. Standard weather apps display passive numbers without connecting ambient readings to practical low-emission routines, affordable indoor air-quality interventions, cleaner commuting routes, or community-scale impact.

ATMOS bridges that gap by pairing live geospatial environmental telemetry with transparent exposure modeling and structured AI guidance grounded strictly in verified local readings.

---

## Key Features

- **Immersive AQI Hero & Dual-Standard Classification**: Live US EPA AQI and Indian CPCB NAQI support across a modern 6-tier scale (`Good`, `Moderate`, `Sensitive`, `Unhealthy`, `Very Unhealthy`, `Hazardous`), featuring an Apple Weather-inspired 6px continuous gradient spectrum bar with glowing indicator dot and an **Outdoor Live vs. Indoor Shield** preview toggle.
- **Deuteranopia Colorblind-Safe Mode**: One-click `Vision / CB-Safe` toggle in the header shifts the entire interface from standard green/yellow/red semantics to a high-contrast Teal → Gold → Burnt Orange → Magenta → Deep Indigo scale, paired with distinct semantic icons so color is never the sole indicator.
- **Live Geospatial Air-Quality Map**: Interactive Leaflet map backed by keyless OpenStreetMap tiles (styled with a dark geospatial filter) and 9 live regional Open-Meteo grid points per city, with selectable `AQI`, `PM2.5`, `PM10`, `NO₂`, and `O₃` layers plus browser geolocation (`Locate Me`).
- **Cleaner Route Finder**: Compares real street-network route alternatives from OSRM (`cycling`, `foot`, `driving`) by sampling live Open-Meteo PM2.5 along each corridor to compute estimated inhaled micrograms (`µg`) and highlight the cleanest route.
- **Cleaner Places Near You**: Queries OpenStreetMap Overpass for nearby parks, gardens, and nature reserves (with automatic fallback to regional open-air sectors) and ranks them by live Open-Meteo PM2.5 readings.
- **30-Day Exposure Analytics (Recharts)**: Interactive Recharts `ComposedChart` comparing modeled 30-day personal exposure reduction trends against neighborhood cohort averages, complete with metric toggles (`Reduction %` vs. `Inhaled µg/day`), selectable high-contrast color themes, 24h/7d trajectories, and screen-reader accessible data tables.
- **ATMOS AI Copilot & Tailored Action Planner**: Server-side `@google/genai` integration returning structured JSON recommendations (`verdict`, `confidence`, `supportingData`, `suggestedActions`, `dataProvenance`) and 9-action household plans (low-emission routines, indoor air hacks, sustainable alternatives).
- **Community Impact Simulator & Local Observations**: Household profile customizer, interactive action checklist with CO₂e and PM2.5 exposure math, neighborhood multiplier slider, and client-persisted local smog reports.
- **Smart Threshold Alerts**: Configurable AQI threshold notifications, upcoming hourly spike warnings, and optimal ventilation window callouts.

---

## Implemented vs. Planned Capabilities

| Capability | Status | Notes |
| --- | --- | --- |
| Live AQI, Weather & 7-Day Telemetry (Open-Meteo) | **Implemented** | Cached server-side via TTL LRU cache with deterministic offline baseline fallback |
| 9-Point Geospatial Map & Layer Switching | **Implemented** | Leaflet + OpenStreetMap tiles + Open-Meteo batched multi-point queries |
| Cleaner Route Exposure Comparison | **Implemented** | OSRM street alternatives + Open-Meteo corridor sampling |
| Nearby Cleaner Parks Discovery | **Implemented** | OpenStreetMap Overpass API + live Open-Meteo AQI ranking |
| 30-Day Exposure Analytics & 24h/7d Charts | **Implemented** | Recharts charts with accessible HTML table toggles |
| 6-Tier Palette + Colorblind-Safe Mode | **Implemented** | Persisted in `localStorage` across views |
| Gemini AI Copilot & Household Action Plan | **Implemented** | Requires `GEMINI_API_KEY` on server; graceful 503 if unconfigured |
| Browser Persistence (`localStorage`) | **Implemented** | Stores selected city, scale, palette mode, household profile, actions, reports |
| User Accounts & Authentication | **Planned** | Currently runs without sign-in; all preferences stay local to the browser |
| Cloud Database for Shared Community Reports | **Planned** | Community reports currently persist locally in browser `localStorage` |
| Wearable / Personal IoT PM2.5 Sensor Sync | **Planned** | Current 30-day personal exposure trend is modeled from ambient PM2.5 + actions |

---

## Screenshots & UI Preview

Screenshot placeholders are ready in [`docs/screenshots/`](docs/screenshots/README.md). Replace the placeholder entries below after capturing your deployment screenshots:

- `docs/screenshots/overview-hero.png` — ATMOS Hero with circular AQI gauge, 6px continuous gradient bar, and live telemetry strip
- `docs/screenshots/live-map-routes.png` — Geospatial multi-point map and Cleaner Route Finder comparison
- `docs/screenshots/exposure-analytics.png` — Recharts 30-day Personal Exposure Reduction vs. Community Average view
- `docs/screenshots/colorblind-safe-mode.png` — Deuteranopia-safe palette with semantic status icons

---

## System Architecture

ATMOS runs as a unified full-stack TypeScript application: a React 19 + Vite SPA served through an Express API gateway (`server.ts`). All third-party API calls and Gemini AI requests execute strictly on the server, protecting credentials and enforcing Zod validation, SSRF host allowlisting, and per-IP rate limiting.

For the full Mermaid architecture diagram and data-flow breakdown, see [`docs/architecture.md`](docs/architecture.md).

---

## Tech Stack

- **Frontend**: React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, Motion (`motion/react`), Recharts 3, Leaflet 1.9, Lucide Icons
- **Backend**: Node.js (22+), Express 4, `tsx`, Zod 4 (runtime schema validation), `@google/genai`
- **External Data Services**: Open-Meteo Air Quality, Weather & Geocoding APIs; OpenStreetMap Tiles & Overpass API; OSRM Public Routing API; Google Gemini API
- **Testing & Quality**: Node built-in test runner (`node:test`) via `tsx --test`, TypeScript strict compiler (`tsc --noEmit`)

---

## Prerequisites

- **Node.js** `22.x` or newer
- **npm** `10.x` or newer
- A **Google Gemini API key** (optional for exploring live maps, forecasts, routes, and analytics; required for the ATMOS AI Copilot and AI Action Planner)

---

## Quick Start & Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/[YOUR-USERNAME]/[YOUR-REPO-NAME].git
cd [YOUR-REPO-NAME]

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# 4. Start the development server (Express API + Vite middleware on port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser.

For production build instructions and troubleshooting, see [`docs/installation.md`](docs/installation.md).

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to version control):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Required for AI features | — | Google Gemini API key used server-side by `/api/assistant/plan` and `/api/assistant/chat`. |
| `PORT` | Optional | `3000` | Port bound by the Express server (`0.0.0.0`). |
| `NODE_ENV` | Optional | `development` | Set to `production` to serve pre-built static assets from `dist/`. |
| `APP_URL` | Optional | — | Canonical public URL of your deployed instance. |

---

## Available Scripts & Testing

```bash
npm run dev      # Start Express + Vite dev server on http://localhost:3000
npm run build    # Build optimized production frontend bundle into dist/
npm start        # Run Express server (use NODE_ENV=production after npm run build)
npm run lint     # Run strict TypeScript type-checking (tsc --noEmit)
npm test         # Execute unit & security test suites (src/domain/*.test.ts & server/*.test.ts)
npm run clean    # Remove dist/ and generated server build artifacts
```

---

## API Overview

All API routes are mounted under `/api` in [`server.ts`](server.ts):

- `GET /api/health` — Server liveness and AI configuration status (boolean only; never exposes secrets)
- `GET /api/air-quality` — Current pollutants, US/India AQI, weather, 24h hourly forecast, and 7-day trend
- `GET /api/air-quality/grid` — 9-point regional Open-Meteo geospatial grid around a coordinate
- `GET /api/places/cleaner` — Nearby parks and green spaces ranked by live PM2.5
- `POST /api/routes/compare` — Street-network route alternatives scored by estimated inhaled PM2.5 (`µg`)
- `GET /api/cities/search` — Global city search via Open-Meteo Geocoding with curated fallback
- `POST /api/assistant/plan` — Structured Gemini household action plan (rate-limited)
- `POST /api/assistant/chat` — Structured Gemini environmental analyst Q&A (rate-limited)

Complete request/response schemas and status codes are documented in [`docs/api-documentation.md`](docs/api-documentation.md).

---

## Data Sources & Modeling Transparency

ATMOS explicitly distinguishes **measured/modeled live telemetry** from **household impact projections**:

- **Live Telemetry**: Ambient PM2.5, PM10, NO₂, O₃, SO₂, CO, US AQI, and weather come from Open-Meteo's live atmospheric APIs, with India CPCB NAQI computed deterministically in `src/domain/aqi.ts`.
- **Offline Fallback**: If upstream telemetry is unreachable, ATMOS transparently displays a deterministic seasonal baseline profile and marks the source accordingly.
- **30-Day Personal vs. Community Exposure Analytics**: Because ATMOS does not yet integrate personal wearable PM2.5 sensors or a shared cloud database, the 30-day comparative trend in `PollutionAnalytics` is deterministically modeled from the active city's live ambient PM2.5, your household profile, your committed mitigation actions, and the selected neighborhood cohort size.

---

## Accessibility & Inclusive Design

- **6-Tier Standard + Deuteranopia Colorblind-Safe Mode**: Toggleable palette (`Vision / CB-Safe`) verified for dark-surface contrast and paired with distinct semantic icons (`Leaf`, `Cloud`, `Shield`, `AlertTriangle`, `ShieldAlert`, `OctagonAlert`).
- **Keyboard & Screen-Reader Support**: Skip-to-main-content link, semantic landmarks (`header`, `aside`, `main`, `nav`), `aria-live="polite"` status updates, accessible ARIA meters, and toggleable HTML data tables beneath every analytical chart.
- **Reduced Motion**: Respects `prefers-reduced-motion: reduce` in the hero particle canvas and transitions.

---

## Security Architecture

- **Zero Client-Side Secrets**: `GEMINI_API_KEY` is read exclusively inside `server/geminiService.ts` and never bundled into the browser.
- **Strict Input Validation**: Every query string and JSON body is validated and sanitized via Zod 4 schemas in `server/security.ts`, with a `32kb` Express JSON body limit.
- **SSRF Protection**: All outbound URLs are constructed exclusively through allowlisted origin builders with strict latitude/longitude range checks.
- **Abuse Mitigation**: Sliding-window per-IP rate limiting (90 req/min for telemetry routes, 15 req/min for AI endpoints) with bounded memory buckets.
- **Prompt-Injection Boundaries**: User questions and telemetry payloads are delimited in structured XML-style tags and treated strictly as untrusted data.

See [`SECURITY.md`](SECURITY.md) for vulnerability reporting instructions.

---

## Deployment Guide

### Production Node.js Deployment

```bash
npm ci
npm run build
NODE_ENV=production PORT=3000 GEMINI_API_KEY="your-key" npx tsx server.ts
```

> **Note**: `package.json` defines `"start": "node server.ts"` (supported natively on Node 22.18+ with TypeScript stripping, or run via `npx tsx server.ts` on earlier Node 22.x builds). Always verify your hosting provider's Node version and inject `GEMINI_API_KEY` via platform secrets rather than `.env` files.

---

## Roadmap

### Phase 1 — Open-Source Foundation & Core Intelligence (Current)
- Live multi-point geospatial AQI mapping, cleaner route comparison, and 7-day dispersion forecasts
- 6-tier AQI visual system, Apple Weather gradient spectrum bar, and Deuteranopia colorblind-safe mode
- Recharts 30-day exposure reduction modeling and structured Gemini AI copilot
- Automated TypeScript checks, unit/security tests, and GitHub Actions CI

### Phase 2 — Community Persistence & Personalization
- Optional user authentication and cloud database persistence for neighborhood smog reports and household profiles
- Push/webhook air-quality threshold alerts and downloadable PDF/CSV household health summaries
- Expanded internationalization (multi-language UI and localized regional AQI advisories)

### Phase 3 — Hardware Sensors & Hyperlocal Forecasting
- Direct ingestion from open low-cost sensor networks (e.g., OpenAQ / PurpleAir / Sensor.Community)
- Personal indoor monitor integration to replace modeled 30-day curves with real indoor PM2.5 logs
- Progressive Web App (PWA) offline mode and installable mobile experience

---

## Contributing

Contributions, bug reports, accessibility improvements, and localization help are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) and our [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) before opening a pull request.

---

## Third-Party Licenses & Attribution

ATMOS relies on open-source software and public environmental APIs. Full attribution notices and third-party license details (including Open-Meteo non-commercial terms and OpenStreetMap ODbL / Tile Usage Policy considerations) are documented in [`docs/THIRD_PARTY_LICENSES.md`](docs/THIRD_PARTY_LICENSES.md).

---

## License

This project is licensed under the **MIT License** — see the [`LICENSE`](LICENSE) file for full details.
