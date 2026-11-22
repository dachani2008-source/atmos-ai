# Urban Air Quality Assistant

A GenAI-powered web application that helps families and residential communities navigate severe winter smog and urban air pollution through live pollutant telemetry, tailored low-emission routines, practical indoor air quality hacks, sustainable alternatives, and transparent personal and neighborhood impact modeling.

## Architecture & Evaluation Alignment

### 1. Problem Statement Alignment
- **Live Location-Aware Smog Telemetry**: Real-time Open-Meteo Air Quality & Geocoding integration supporting both **India CPCB NAQI** and **US EPA AQI** scales, six-pollutant breakdown (PM2.5, PM10, NO₂, O₃, SO₂, CO), winter thermal-inversion analysis, and automated **Safe Ventilation Window** detection from 24-hour forecasts.
- **Family & Community Tailoring**: Configurable household scope (individual, family, residential community/RWA), vulnerable members (infants/children, older adults, asthma/respiratory, pregnant), commute mode, cooking/heating fuel, and indoor filtration access.
- **Direct Impact Modeling**: Interactive simulator showing baseline vs. projected indoor PM2.5 (`µg/m³`), daily inhaled PM2.5 lung dose (`µg/day`), weekly & annual household CO₂e avoided, and a **Community Multiplier** (`1–200 households`) with mature urban tree equivalence.
- **Server-Side GenAI Planner & Advisor**: Structured Gemini (`gemini-4-hydrogen`) action plan generator with strict JSON schema output plus a grounded multi-turn Smog Advisor.

### 2. Code Quality
- Strict TypeScript across client, pure domain logic (`src/domain/`), and Express server (`server/`).
- Decoupled pure calculation modules (`aqi.ts`, `impact.ts`, `cities.ts`) isolated from React rendering for clarity and testability.

### 3. Security
- **Server-Side Secret Isolation**: `GEMINI_API_KEY` is accessed strictly inside `server/geminiService.ts` and never exposed to browser bundles.
- **Runtime Input Validation**: Every API route enforces `zod` schemas (`server/security.ts`) with coordinate range bounds, enum whitelists, string length limits, and control-character stripping.
- **SSRF Protection**: Outbound upstream calls strictly construct allowlisted `air-quality-api.open-meteo.com` and `geocoding-api.open-meteo.com` URLs via `URLSearchParams`.
- **Rate Limiting & Payload Bounds**: Bounded sliding-window per-IP rate limiter, `32kb` JSON body limit, security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), and prompt-injection context delimiters.

### 4. Efficiency
- **Bounded TTL LRU Cache with Request Coalescing** (`server/cache.ts`): Deduplicates concurrent identical city/AQI requests and caches live telemetry (5 min) and geocoding (24 h) while capping memory size.
- **Client-Side Cancellation & Debouncing**: `AbortController` prevents stale network races on rapid city searches; 280ms debounced search; zero heavy charting libraries (lightweight accessible native visualization).

### 5. Accessibility (WCAG 2.2 AA)
- Skip-to-main-content link, semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), visible high-contrast `:focus-visible` outlines, and `prefers-reduced-motion` support.
- Non-hue-only severity signaling (numeric AQI + text category + icon + explicit mask/outdoor guidance).
- Interactive 24-hour forecast chart paired with an accessible **Data Table** view toggle and `aria-live="polite"` regions.

### 6. Automated Testing
Run the full unit test suite covering AQI math, diminishing-return impact formulas, Zod validation, SSRF URL guards, TTL LRU cache coalescing, and sliding-window rate limiting:

```bash
npm test
npm run lint
npm run build
```

## Local Development

```bash
npm install
npm run dev
```
