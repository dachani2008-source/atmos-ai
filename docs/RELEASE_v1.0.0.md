# ATMOS v1.0.0 — Release Preparation & Draft Notes

> **Status**: Draft prepared for manual maintainer review and tagging. **Not yet published.**

---

## Versioning Guidance

ATMOS follows **Semantic Versioning 2.0.0** (`MAJOR.MINOR.PATCH`):

- **MAJOR (`X.0.0`)**: Breaking changes to `/api/*` contracts, environment variable requirements, or `localStorage` schema migrations.
- **MINOR (`0.X.0`)**: Backward-compatible features (e.g., new pollutant layers, Phase 2 optional auth/database support, new sensor providers).
- **PATCH (`0.0.X`)**: Backward-compatible bug fixes, security hardening, accessibility improvements, and dependency patches.

Before tagging `v1.0.0`, optionally update `"version": "1.0.0"` and `"name": "atmos-urban-air-quality"` in `package.json` if you want npm metadata aligned with the GitHub release tag.

---

## Draft GitHub Release Notes (`v1.0.0`)

### ATMOS v1.0.0 — Urban Air Quality Intelligence

**Making clean-air intelligence accessible to everyone.**

ATMOS `v1.0.0` is the first public open-source release of our AI-powered urban air-quality intelligence platform designed to help individuals, families, and communities navigate severe winter smog and everyday urban air pollution.

#### Highlights
- **6-Tier AQI Hero & Inclusive Accessibility**: Live US EPA AQI & Indian CPCB NAQI support, continuous 6px AQI gradient spectrum bar, Outdoor Live vs. Indoor Shield lens, and one-click **Deuteranopia Colorblind-Safe (`CB-Safe`)** palette paired with semantic icons.
- **Live Geospatial Mapping & Cleaner Routes**: 9-point regional Open-Meteo telemetry on an interactive dark-styled Leaflet/OpenStreetMap canvas, plus OSRM street-network route comparison quantifying inhaled PM2.5 (`µg`) across cycling, walking, and driving corridors.
- **30-Day Exposure Analytics (Recharts)**: Interactive Recharts comparison of modeled personal PM2.5 exposure reduction against neighborhood cohort averages, 24h/7d dispersion curves, and screen-reader accessible HTML data tables.
- **ATMOS AI Copilot & Action Planner**: Server-side Google Gemini integration grounded strictly in live telemetry and household profiles, returning structured verdicts, provenance notes, and 9-item low-emission/indoor-air plans.
- **Security & Open-Source Ready**: Server-only `GEMINI_API_KEY`, Zod 4 validation, outbound URL allowlisting, per-IP sliding-window rate limiting, 21 automated domain/security tests, MIT License, and GitHub Actions CI.

#### Important Notes
- **Data Modeling Transparency**: 30-day personal vs. community curves are modeled deterministically from live ambient PM2.5, household profile, and committed actions (personal wearable sensor ingestion is planned for Phase 3).
- **External API Terms**: Open-Meteo's free tier is non-commercial (CC BY 4.0), OSM public tiles follow the OSM Tile Usage Policy, and OSRM's public demo server is non-production only. See `docs/THIRD_PARTY_LICENSES.md`.

---

## Pre-Release Manual Checklist

Complete every item below before tagging and publishing `v1.0.0` on GitHub:

- [ ] Remove unreferenced challenge screenshots in `public/assets/aistudio/` so they are not committed or bundled into `dist/`.
- [ ] Confirm `.env` is NOT staged (`git status`) and no private keys exist in commit history.
- [ ] Verify `npm run lint`, `npm test`, and `npm run build` all pass locally.
- [ ] Run `bun audit` and confirm zero unaddressed vulnerabilities.
- [ ] Push `main` to `https://github.com/dachani2008-source/intelligent-aqi` and verify the GitHub Actions `CI` workflow passes green.
- [ ] Enable **Private vulnerability reporting** and **Dependabot alerts** under **Settings → Code security** on GitHub.
- [ ] Create and push annotated tag `v1.0.0`, then publish the GitHub Release using the draft notes above:
  ```bash
  git tag -a v1.0.0 -m "ATMOS v1.0.0 — Initial Open-Source Release"
  git push origin v1.0.0
  ```
