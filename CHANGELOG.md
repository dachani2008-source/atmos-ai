# Changelog

All notable changes to **ATMOS — Urban Air Quality Intelligence** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — Unreleased (Prepared for Initial Public Release)

### Added
- **Immersive ATMOS Hero & 6-Tier AQI System**: Circular animated AQI gauge supporting US EPA AQI and India CPCB NAQI, a continuous 6px linear gradient spectrum bar with glowing indicator dot, Outdoor Live vs. Indoor Shield toggle, and ambient particle visualization respecting `prefers-reduced-motion`.
- **Deuteranopia Colorblind-Safe Mode (`Vision / CB-Safe`)**: Persistent toggle switching all severity colors across Hero, Map, Forecast, Health Cards, Cleaner Places, and Analytics to a high-contrast Teal → Gold → Burnt Orange → Magenta → Deep Indigo progression paired with distinct semantic icons.
- **Live Geospatial Air-Quality Map**: Interactive Leaflet map over OpenStreetMap tiles with 9-point batched Open-Meteo sector telemetry, `AQI` / `PM2.5` / `PM10` / `NO₂` / `O₃` layer switcher, browser geolocation (`Locate Me`), and floating station HUD.
- **Cleaner Route Finder**: Compares up to 3 live OSRM street corridors (`cycling`, `foot`, `driving`) using sampled Open-Meteo PM2.5 to estimate inhaled microgram load (`µg`) per trip.
- **Cleaner Nearby Places**: Discovers nearby parks, gardens, and nature reserves via OpenStreetMap Overpass (with regional green-belt fallback) ranked by live Open-Meteo PM2.5.
- **30-Day Exposure Analytics (Recharts)**: Interactive Recharts `ComposedChart` comparing modeled 30-day personal exposure reduction against neighborhood cohort averages, plus 24h/7d trajectories, metric toggles (`Reduction %` vs. `Inhaled µg/day`), selectable high-contrast color palettes, and accessible HTML data table toggles.
- **ATMOS AI Copilot & Household Action Planner**: Server-proxied `@google/genai` endpoints (`/api/assistant/chat`, `/api/assistant/plan`) returning structured JSON verdicts, supporting telemetry, and 9-item household plans with automatic model fallback.
- **Community Impact Hub & Smart Notifications**: Household profile editor, interactive mitigation checklist with CO₂e and PM2.5 exposure reduction math, neighborhood cohort multiplier, local smog observations, and configurable AQI threshold alerts.
- **Security & Testing Infrastructure**: Express Zod 4 input validation, outbound allowlisted URL builders, per-IP sliding-window rate limiting, HTTP security headers, DOM-safe Leaflet tooltips, 21 automated domain/security tests, and GitHub Actions CI.
- **Open-Source Governance & Documentation**: MIT License, README with genuine app screenshots, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, GitHub issue/PR templates, architecture/API/installation docs, and third-party license audit.
