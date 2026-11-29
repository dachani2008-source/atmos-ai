# System Architecture

ATMOS is structured as a full-stack TypeScript web application where a React 19 + Vite single-page application communicates exclusively with an Express API gateway (`server.ts`). The server isolates secrets, validates and sanitizes every incoming request, caches upstream telemetry in memory, and proxies structured Gemini AI calls.

---

## High-Level Component Diagram

```mermaid
flowchart LR
  subgraph Browser["Browser Client (React 19 + Vite + Tailwind v4)"]
    UI["ATMOS Views\n(Hero, Live Map, Forecast,\nInsights/Recharts, Routes, Community)"]
    Copilot["ATMOS AI Copilot Drawer\n& Notification Center"]
    Domain["Shared Pure Domain Logic\n(src/domain/aqi.ts, impact.ts, cities.ts)"]
    LocalStore[("Browser localStorage\n(City, Scale, Palette Mode,\nHousehold Profile, Actions, Reports)")]
    OSMMap["Leaflet Map Tiles\n(OpenStreetMap)"]
  end

  subgraph Server["Express Backend (server.ts)"]
    Middleware["Security Headers +\nZod Validation + 32kb Limit +\nPer-IP Sliding-Window Rate Limit"]
    AQService["server/airQualityService.ts\n(SSRF-Allowlisted Builders)"]
    Cache[("In-Memory TTL LRU Cache\n(server/cache.ts)")]
    GeminiSvc["server/geminiService.ts\n(@google/genai Structured JSON)"]
  end

  subgraph Upstream["External Public & AI APIs"]
    OpenMeteo["Open-Meteo\n(Air Quality, Weather, Geocoding)"]
    Overpass["OpenStreetMap Overpass API\n(Nearby Parks & Reserves)"]
    OSRM["OSRM Public Router\n(Street Route Alternatives)"]
    Gemini["Google Gemini API\n(GEMINI_API_KEY server-side)"]
  end

  subgraph Planned["Planned (Not Yet Implemented)"]
    Auth["User Authentication\n(Planned)"]
    CloudDB[("Shared Cloud Database\n(Planned)")]
  end

  UI --> Domain
  UI <--> LocalStore
  UI --> OSMMap
  UI -->|"/api/*"| Middleware
  Copilot -->|"/api/assistant/*"| Middleware

  Middleware --> AQService
  Middleware --> GeminiSvc
  AQService <--> Cache
  AQService --> OpenMeteo
  AQService --> Overpass
  AQService --> OSRM
  GeminiSvc --> Gemini

  Server -. "Future Phase 2" .-> Auth
  Server -. "Future Phase 2" .-> CloudDB
```

---

## Directory Structure

```text
├── server.ts                      # Express entrypoint (mounts /api/* + Vite dev middleware or dist/)
├── server/
│   ├── airQualityService.ts       # Open-Meteo, Overpass, and OSRM aggregation & caching
│   ├── cache.ts                   # Bounded in-memory TTL LRU cache with in-flight deduplication
│   ├── geminiService.ts           # Server-side @google/genai client, schemas, and model fallback
│   ├── security.ts                # Zod schemas, sanitizers, SSRF URL builders, rate limiter, headers
│   ├── cache.test.ts              # Cache eviction, TTL, and coalescing unit tests
│   └── security.test.ts           # Validation, SSRF, and rate-limiter security tests
├── src/
│   ├── App.tsx                    # Top-level state, persistent preferences, view switcher
│   ├── main.tsx                   # React root mount
│   ├── index.css                  # Tailwind v4 entrypoint & dark geospatial Leaflet styling
│   ├── domain/
│   │   ├── types.ts               # Shared frontend/backend TypeScript contracts
│   │   ├── aqi.ts                 # US/India AQI math, 6-tier & CB-safe palettes, ventilation & route dose
│   │   ├── impact.ts              # Household action catalog, CO2e math, 30-day cohort exposure model
│   │   ├── cities.ts              # Featured cities & deterministic offline fallback snapshots
│   │   ├── haptics.ts             # Subtle Vibration API helper
│   │   ├── aqi.test.ts            # Unit tests for AQI classification, palettes, ventilation, dose math
│   │   └── impact.test.ts         # Unit tests for household impact & 30-day cohort modeling
│   ├── hooks/
│   │   ├── useAirQuality.ts       # Live city snapshot loader with abort cancellation
│   │   ├── useRegionalIntelligence.ts # Parallel 9-point grid & nearby parks loader
│   │   └── usePersistentState.ts  # Resilient localStorage React state hook
│   └── components/
│       ├── AtmosSidebar.tsx       # Desktop sidebar, top utility header (search, NAQI/US, CB-Safe), mobile nav
│       ├── AtmosHero.tsx          # Animated AQI circular gauge, 6px gradient bar, particle canvas
│       ├── SmartHealthCards.tsx   # Household-tailored safety guidance cards
│       ├── LiveAirMap.tsx         # Leaflet map with 9-point sector halos, pollutant layers & route polylines
│       ├── ForecastTimeline.tsx   # 24-hour hourly forecast strip with best window & peak callouts
│       ├── CleanAirPlaces.tsx     # Ranked nearby parks & green spaces
│       ├── PollutionAnalytics.tsx # Recharts 30-day personal vs. community chart & 24h/7d trajectory
│       ├── CleanerRouteFinder.tsx # OSRM + Open-Meteo route exposure comparator
│       ├── CommunityHub.tsx       # Household profile, action simulator, AI plan, community reports
│       ├── AtmosAiCopilot.tsx     # Slide-over environmental AI analyst drawer
│       └── NotificationCenter.tsx # Threshold alert drawer & user preferences
└── docs/                          # Architecture, installation, API, licensing, and screenshot guides
```

---

## Core Data Flows

### 1. Live Telemetry & Resilience Flow
1. Browser calls `GET /api/air-quality?lat=...&lon=...` via `useAirQuality`.
2. Express validates coordinates with `airQualityQuerySchema` and checks `airQualityCache` (5-minute TTL, 150-entry LRU with in-flight request coalescing).
3. On cache miss, `server/airQualityService.ts` queries Open-Meteo Air Quality (3 past days + 4 forecast days) and Open-Meteo Weather in parallel using SSRF-safe URL builders.
4. India CPCB NAQI is derived deterministically from PM2.5 (`computeIndiaPm25Aqi`), and 24-hour/7-day series are assembled.
5. If Open-Meteo is temporarily unreachable or times out (`6.5s`), the service returns a deterministic seasonal baseline snapshot marked `source: "seasonal-baseline"` so the UI remains usable and honest.

### 2. Cleaner Route Exposure Scoring
1. Browser submits origin/destination coordinates and travel mode (`cycling`, `foot`, `driving`) to `POST /api/routes/compare`.
2. Server validates bounds and enforces a `0.2 km – 120 km` metro range.
3. Server fetches up to 3 route alternatives from OSRM, extracts 3 waypoints per route (25%, 50%, 75%), and runs a single batched Open-Meteo multi-point PM2.5 query.
4. Each route's estimated inhaled dose (`µg`) is calculated from average PM2.5, trip duration, and mode-specific inhalation rates (`calculateRouteInhaledUg`), then ranked from cleanest to highest exposure.

### 3. Structured Gemini AI Intelligence
1. Client sends household context and live telemetry to `POST /api/assistant/plan` or `POST /api/assistant/chat`.
2. `aiRateLimiter` limits traffic to 15 requests/minute per IP; Zod validates and strips control characters from all text fields.
3. `server/geminiService.ts` wraps user data inside `<household_context>`, `<live_air_context>`, and `<user_question>` boundaries and requests strict JSON schema responses (`responseMimeType: "application/json"`).
4. Model fallback automatically retries transient `429`/`500`/`503` failures between configured Gemini models before returning a clean, safe error message.

---

## Persistence & State Model

- **Server-Side**: Stateless across restarts; in-memory `TtlLruCache` accelerates repeat city, grid, park, and route queries without requiring external Redis/database infrastructure.
- **Client-Side**: User city choice, NAQI/US scale, standard/colorblind palette mode, household profile, committed mitigation actions, alert preferences, and local community reports persist in browser `localStorage`.
- **No Database / No Auth (Current Release)**: Intentionally lightweight for instant open-source deployment. Shared multi-user persistence and authentication are scoped for Phase 2 of the roadmap.
