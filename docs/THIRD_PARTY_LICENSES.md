# Third-Party Licenses, Data Terms & Attribution Audit

**ATMOS — Urban Air Quality Intelligence** source code is licensed under the [MIT License](../LICENSE) (`Copyright (c) 2026 Shashank Reddy Dachani`).

> **Important Scope Notice**: The MIT License applies **only** to ATMOS's original source code. It does **not** grant commercial rights, redistribution waivers, or service-level guarantees for third-party APIs, map tiles, datasets, or external assets listed below. Anyone deploying ATMOS publicly or commercially must comply with each external provider's license and terms of service.

---

## 1. Direct npm Dependencies (Verified Against Installed `node_modules` & `package.json`)

All 23 direct dependencies (14 runtime + 9 development) were audited against their installed package metadata and use permissive OSI-approved licenses:

### Runtime Dependencies

| Package | Version Range | Installed | Purpose | License | Official Link |
| --- | --- | --- | --- | --- | --- |
| `@google/genai` | `^3.6.1` | `3.6.1` | Server-side Google Gemini SDK | Apache-2.0 | https://github.com/googleapis/js-genai |
| `@tailwindcss/vite` | `^4.3.3` | `4.3.5` | Tailwind CSS v4 Vite integration | MIT | https://tailwindcss.com |
| `@types/leaflet` | `^1.9.23` | `1.9.23` | TypeScript definitions for Leaflet | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@vitejs/plugin-react` | `^6.1.1` | `6.3.0` | React plugin for Vite | MIT | https://github.com/vitejs/vite-plugin-react |
| `dotenv` | `^17.2.3` | `17.4.2` | Loads `.env` into `process.env` | BSD-2-Clause | https://github.com/motdotla/dotenv |
| `express` | `^4.21.2` | `4.22.3` | HTTP API gateway & static server | MIT | https://expressjs.com |
| `leaflet` | `^1.9.4` | `1.9.4` | Interactive geospatial mapping | BSD-2-Clause | https://leafletjs.com |
| `lucide-react` | `^0.546.0` | `0.546.0` | UI & semantic AQI icons | ISC | https://lucide.dev |
| `motion` | `^12.23.24` | `12.43.0` | Declarative UI motion transitions | MIT | https://github.com/motiondivision/motion |
| `react` | `^19.0.1` | `19.3.1` | UI component library | MIT | https://react.dev |
| `react-dom` | `^19.0.1` | `19.3.1` | React DOM renderer | MIT | https://react.dev |
| `recharts` | `^3.11.2` | `3.11.2` | 30-day & 24h/7d SVG data charts | MIT | https://github.com/recharts/recharts |
| `vite` | `^8.3.0` | `8.3.8` | Frontend bundler & dev middleware | MIT | https://vite.dev |
| `zod` | `^4.6.7` | `4.6.7` | Runtime API input validation | MIT | https://zod.dev |

### Development Dependencies

| Package | Version Range | Installed | Purpose | License | Official Link |
| --- | --- | --- | --- | --- | --- |
| `@types/express` | `^4.17.21` | `4.17.25` | Express TypeScript types | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@types/node` | `^22.14.0` | `22.20.5` | Node.js TypeScript types | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@types/react` | `^19.3.0` | `19.3.0` | React TypeScript types | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `@types/react-dom` | `^19.3.0` | `19.3.0` | React DOM TypeScript types | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `autoprefixer` | `^10.4.21` | `10.7.0` | CSS vendor prefixing | MIT | https://github.com/postcss/autoprefixer |
| `esbuild` | `^0.25.0` | `0.25.12` | Fast JS/TS bundler & transpiler | MIT | https://esbuild.github.io |
| `tailwindcss` | `^4.3.3` | `4.3.5` | Utility-first CSS framework | MIT | https://tailwindcss.com |
| `tsx` | `^4.21.0` | `4.23.15` | TypeScript runtime for dev & tests | MIT | https://tsx.hirok.io |
| `typescript` | `^7.0.2` | `7.0.2` | Static type checker (`tsc --noEmit`) | Apache-2.0 | https://www.typescriptlang.org |

### Notable Transitive Dependencies (228 Installed Packages Scanned)

Scanning all 228 packages inside `node_modules` found **zero GPL, AGPL, LGPL, or UNLICENSED packages**. Three transitive packages carry non-MIT licenses worth noting for compliance transparency:

| Package | Installed | Brought In By | License | Review Note |
| --- | --- | --- | --- | --- |
| `lightningcss` & `lightningcss-linux-x64-gnu` | `1.33.0` | `@tailwindcss/vite` / `tailwindcss` | **MPL-2.0** | File-level weak copyleft; compatible with MIT projects when used unmodified as a build tool. |
| `caniuse-lite` | `1.0.30001826` | `autoprefixer` | **CC-BY-4.0** | Attribution required if redistributed directly; used as a build-time browserslist dataset. |
| `victory-vendor` | `38.1.1` | `recharts` | **MIT AND ISC AND BSD-3-Clause** | Permissive multi-license bundle. |

---

## 2. External APIs, Geospatial Services & Usage Restrictions

### Open-Meteo (Air Quality, Weather & Geocoding APIs)
- **Purpose**: Live ambient pollutants (`PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, `CO`), US AQI, 24-hour and 7-day forecasts, 9-point regional station grids, current weather, and global city geocoding (`server/airQualityService.ts`).
- **License / Terms**: Free public endpoints (`air-quality-api.open-meteo.com`, `api.open-meteo.com`, `geocoding-api.open-meteo.com`) are provided under **CC BY 4.0** for **non-commercial use only**.
- **Attribution Requirement**: Clear attribution to `Open-Meteo` (present in `AtmosHero.tsx`, `LiveAirMap.tsx`, `ForecastTimeline.tsx`, `CleanAirPlaces.tsx`, and `README.md`).
- **Commercial-Use Restrictions (IMPORTANT — MANUAL REVIEW REQUIRED FOR COMMERCIAL DEPLOYMENTS)**:
  - **Open-source code distribution & personal/educational/non-commercial demos**: Permitted under Open-Meteo's free tier with attribution and reasonable caching (ATMOS caches responses for 5–10 minutes server-side).
  - **Commercial applications, monetized SaaS, or paid/ad-supported deployments**: **NOT permitted** on the free Open-Meteo endpoints. Commercial deployers must purchase an Open-Meteo Commercial API plan and configure their commercial endpoint/key.
- **API Usage Restrictions**: Fair-use daily/minute call limits apply; do not disable server-side caching in `server/airQualityService.ts`.
- **Official Docs & Terms**: https://open-meteo.com/en/terms and https://open-meteo.com/en/pricing

### OpenStreetMap Data & Standard Raster Tiles
- **Purpose**: Base map raster tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) rendered inside Leaflet in `src/components/LiveAirMap.tsx`.
- **License / Terms**: Map data is © OpenStreetMap contributors under the **Open Database License (ODbL 1.0)**; map tiles are CC BY-SA 2.0.
- **Attribution Requirement**: Visible `© OpenStreetMap contributors` attribution (rendered directly in Leaflet's map attribution control in `LiveAirMap.tsx`).
- **Commercial & API Usage Restrictions**: Public `tile.openstreetmap.org` servers are volunteer-funded and governed by the strict **OSM Tile Usage Policy** (no heavy traffic, no bulk downloading/scraping, no commercial high-volume apps). Production or high-traffic deployments should self-host tiles or use a dedicated tile provider (e.g., MapTiler, Protomaps, Stadia, Mapbox).
- **Official Docs & Terms**: https://www.openstreetmap.org/copyright and https://operations.osmfoundation.org/policies/tiles/

### OpenStreetMap Overpass API (`overpass-api.de`)
- **Purpose**: Discovers nearby parks, botanical gardens, and nature reserves around the active city (`server/airQualityService.ts`).
- **License / Terms**: Underlying OpenStreetMap data is **ODbL 1.0**.
- **Attribution Requirement**: `© OpenStreetMap contributors`.
- **Commercial & API Usage Restrictions**: Public `overpass-api.de` is a shared community endpoint with strict fair-use rate limits and query timeouts. ATMOS limits queries to a `4s` timeout, caches results for 10 minutes, and falls back to regional open-air sectors if throttled. High-volume production deployments should self-host Overpass or a local spatial index.
- **Official Docs & Terms**: https://wiki.openstreetmap.org/wiki/Overpass_API and https://dev.overpass-api.de/overpass-doc/en/

### OSRM Public Demo Routing Service (`router.project-osrm.org`)
- **Purpose**: Computes up to 3 street-network route alternatives (`cycling`, `foot`, `driving`) for the Cleaner Route Finder (`server/airQualityService.ts`).
- **License / Terms**: OSRM software is **BSD-2-Clause**; underlying road data is OpenStreetMap **ODbL 1.0**.
- **Attribution Requirement**: `© OpenStreetMap contributors` / Project OSRM.
- **Commercial & API Usage Restrictions (IMPORTANT — DEMO SERVER ONLY)**: The hosted `router.project-osrm.org` endpoint is explicitly a **non-production demonstration server** with no SLA and strict rate limits. Production or commercial deployments must self-host OSRM or integrate a commercial routing API.
- **Official Docs & Terms**: https://github.com/Project-OSRM/osrm-backend and https://project-osrm.org/

### Google Gemini API
- **Purpose**: Generates structured household action plans (`/api/assistant/plan`) and ATMOS AI Copilot responses (`/api/assistant/chat`) via `@google/genai` (`server/geminiService.ts`).
- **License / Terms**: `@google/genai` SDK is **Apache-2.0**; hosted API usage is governed by the **Gemini API Additional Terms of Service**.
- **Attribution & Commercial Restrictions**: Deployers must supply their own `GEMINI_API_KEY`, comply with Google's Generative AI Prohibited Use Policy, and review free-tier vs. paid-tier data-handling and rate-limit terms before commercial launch.
- **Official Docs & Terms**: https://ai.google.dev/gemini-api/terms

---

## 3. Fonts, Icons & Static Assets

### Web Fonts (`index.html`)
- **Assets**: `Bricolage Grotesque`, `Plus Jakarta Sans`, and `JetBrains Mono` loaded via Google Fonts (`fonts.googleapis.com`).
- **License**: **SIL Open Font License (OFL) 1.1** (permits free commercial and non-commercial use; fonts themselves cannot be sold standalone).
- **Attribution / Privacy Note**: Loading from `fonts.googleapis.com` sends client requests to Google's CDN; privacy-sensitive EU/GDPR production deployments may choose to self-host these fonts via Fontsource.
- **Official Docs**: https://fonts.google.com/attribution

### Icons (`lucide-react`)
- **Purpose**: Navigation, weather, and semantic AQI severity icons (`Leaf`, `Cloud`, `Shield`, `AlertTriangle`, `ShieldAlert`, `OctagonAlert`, etc.).
- **License**: **ISC License** (permissive; commercial and non-commercial use permitted).
- **Official Docs**: https://lucide.dev/license

### Images & Repository Assets (FLAGGED FOR MANUAL CLEANUP)
- **`docs/screenshots/*.png`**: Original application screenshots captured directly from ATMOS; covered under the repository MIT License (`Copyright (c) 2026 Shashank Reddy Dachani`).
- **`public/assets/aistudio/*.png` (FLAGGED FOR MANUAL REVIEW / REMOVAL)**: Three unreferenced PNG files (`image_1d57158e.png`, `image_73e6f49d.png`, `image_dc57824d.png`) from earlier challenge/evaluation prompt uploads currently exist in `public/assets/aistudio/`. They are **not** referenced by any app code, contain third-party platform UI screenshots, and are copied into `dist/` by Vite. **Remove `public/assets/aistudio/` before pushing to a public GitHub repository.**
