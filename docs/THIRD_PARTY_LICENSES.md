# Third-Party Licenses, Data Terms & Attribution

ATMOS is released under the [MIT License](../LICENSE). It depends on open-source packages and external public data/AI services, each governed by its own license or terms of service. Before deploying ATMOS commercially or at high scale, review the requirements below.

---

## Open-Source Dependencies

| Package / Asset | License | Role in ATMOS |
| --- | --- | --- |
| React & React DOM | MIT | UI component runtime |
| Vite & `@vitejs/plugin-react` | MIT | Frontend build tool & dev middleware |
| Tailwind CSS & `@tailwindcss/vite` | MIT | Utility CSS framework |
| TypeScript | Apache-2.0 | Static type checking |
| Express | MIT | HTTP API server |
| Zod | MIT | Runtime request validation & sanitization |
| Recharts | MIT | 30-day exposure & 24h/7d data visualizations |
| Leaflet | BSD-2-Clause | Interactive geospatial map engine |
| Motion (`motion/react`) | MIT | Declarative UI transitions |
| Lucide React | ISC | Accessible UI & severity icons |
| `@google/genai` | Apache-2.0 | Official Google Gemini TypeScript SDK |
| `dotenv` | BSD-2-Clause | Environment variable loading |
| `tsx` | MIT | TypeScript runtime for dev & unit tests |
| Google Fonts (`Inter`, `Space Grotesk`, `JetBrains Mono`) | SIL Open Font License (OFL) 1.1 | Web typography loaded in `index.html` |

---

## External APIs & Data Service Terms

### 1. Open-Meteo (Air Quality, Weather & Geocoding APIs)
- **Usage**: Live pollutants, hourly/7-day forecast, weather telemetry, and city geocoding.
- **License / Terms**: Open-Meteo's free public endpoints are provided under **CC BY 4.0** for **non-commercial use** with attribution (`Open-Meteo`). Commercial deployments or high-volume usage require an [Open-Meteo commercial API plan](https://open-meteo.com/en/pricing).

### 2. OpenStreetMap Tiles & Overpass API
- **Usage**: Base map raster tiles (`tile.openstreetmap.org`) in `LiveAirMap.tsx` and nearby park discovery (`overpass-api.de`) in `server/airQualityService.ts`.
- **License / Terms**: Map data © OpenStreetMap contributors under the **Open Database License (ODbL)**. Public OSM tile and Overpass servers are community-run with strict fair-use limits ([OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)). High-traffic production deployments should self-host tiles or use a dedicated tile/Overpass provider.

### 3. OSRM Public Demo Router (`router.project-osrm.org`)
- **Usage**: Street-network route alternatives for the Cleaner Route Finder.
- **Terms**: The public OSRM server is intended for low-volume demonstration and development. Production deployments with sustained traffic should host an independent OSRM instance or use a commercial routing provider.

### 4. Google Gemini API
- **Usage**: Server-side structured household action plans and ATMOS AI environmental copilot responses.
- **Terms**: Governed by the [Gemini API Terms of Service](https://ai.google.dev/gemini-api/terms). Each deployer supplies their own `GEMINI_API_KEY`.
