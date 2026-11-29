# ATMOS Application Screenshots

All images in this directory are genuine screenshots captured directly from the running ATMOS application at `1440×900` desktop resolution and embedded in the root [`README.md`](../../README.md):

| File | Application View | Highlights |
| --- | --- | --- |
| [`main-dashboard.png`](main-dashboard.png) | Overview (Standard 6-Tier Palette) | Animated AQI circular gauge, 6px continuous gradient bar with indicator dot, live Open-Meteo telemetry strip, Smart Health Guidance cards |
| [`aqi-visualization.png`](aqi-visualization.png) | Overview (`CB-Safe` + `Indoor Shield`) | Deuteranopia colorblind-safe Teal → Gold → Burnt Orange → Magenta → Deep Indigo palette, semantic status icons, and Indoor Shield comparison |
| [`live-pollution-map.png`](live-pollution-map.png) | Live Map | Leaflet dark-styled OpenStreetMap basemap with 9 live Open-Meteo regional grid halos, floating station HUD, and 6-tier legend |
| [`cleaner-route-finder.png`](cleaner-route-finder.png) | Cleaner Routes | Live OSRM street corridor alternatives overlaid on the map with sampled Open-Meteo PM2.5 inhaled-dose (`µg`) comparison |
| [`analytics-dashboard.png`](analytics-dashboard.png) | Insights | Recharts 30-day Personal Exposure Reduction vs. Community Average chart, selectable high-contrast color combos, and KPI summary strip |
| [`ai-copilot.png`](ai-copilot.png) | ATMOS AI Copilot | Slide-over environmental analyst drawer with live city/AQI/PM2.5 context and quick-ask prompts |

## Updating Screenshots

After UI changes, start the local dev server (`npm run dev`) and recapture any updated views at `1440×900` (with zero personal secrets or private keys visible on screen).
