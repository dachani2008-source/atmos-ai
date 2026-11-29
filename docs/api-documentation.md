# API Documentation

All API endpoints are served by the Express server in [`server.ts`](../server.ts) under `/api`.

- **Content-Type**: `application/json` (request body limit: `32kb`)
- **Validation**: All parameters are validated using Zod 4 schemas in [`server/security.ts`](../server/security.ts). Invalid requests return HTTP `400`.
- **Rate Limits**:
  - Telemetry & Routing routes: `90 requests / 60 seconds` per IP
  - AI Copilot & Action Plan routes: `15 requests / 60 seconds` per IP
  - Exceeded limits return HTTP `429` with a `Retry-After` header.

---

## 1. Health Check

### `GET /api/health`

Returns server readiness and whether `GEMINI_API_KEY` is configured (boolean only; never leaks secrets).

**Response (`200 OK`)**

```json
{
  "status": "ok",
  "timestamp": "2026-01-01T12:00:00.000Z",
  "aiConfigured": true
}
```

---

## 2. Live Air Quality & Forecast

### `GET /api/air-quality`

Fetches current pollutants (`PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, `CO`), US EPA AQI, computed India CPCB NAQI, current weather, 24-hour hourly forecast, and 7-day daily summary for any valid coordinate.

**Query Parameters**

| Parameter | Type | Required | Constraints |
| --- | --- | --- | --- |
| `lat` | number | Yes | `-90` to `90` |
| `lon` | number | Yes | `-180` to `180` |
| `name` | string | No | Max 80 chars |
| `region` | string | No | Max 80 chars |
| `country` | string | No | Max 80 chars |
| `cityId` | string | No | `^[a-zA-Z0-9_-]+$`, max 60 chars |

**Response (`200 OK`, `Cache-Control: public, max-age=180`)**

```json
{
  "location": {
    "id": "new-delhi",
    "name": "New Delhi",
    "region": "Delhi",
    "country": "India",
    "latitude": 28.6139,
    "longitude": 77.209
  },
  "timestamp": "2026-01-01T12:00",
  "source": "live-open-meteo",
  "usAqi": 168,
  "indiaAqi": 214,
  "pollutants": {
    "pm25": 94.2,
    "pm10": 152.0,
    "no2": 48.5,
    "o3": 36.1,
    "so2": 14.2,
    "co": 1120.0
  },
  "weather": {
    "temperatureC": 16.4,
    "humidityPct": 62,
    "windSpeedKmh": 7.5,
    "windDirectionDeg": 310,
    "isLive": true
  },
  "hourly": [],
  "daily": []
}
```

> If upstream Open-Meteo is unreachable, the endpoint returns a deterministic fallback snapshot with `"source": "seasonal-baseline"`.

---

## 3. Regional 9-Point Geospatial Grid

### `GET /api/air-quality/grid`

Fetches live Open-Meteo pollutant readings across 9 urban sectors around a center coordinate in one batched request.

**Query Parameters**

| Parameter | Type | Required | Constraints |
| --- | --- | --- | --- |
| `lat` | number | Yes | `-90` to `90` |
| `lon` | number | Yes | `-180` to `180` |
| `name` | string | No | Max 80 chars (default `"City"`) |

**Response (`200 OK`, `Cache-Control: public, max-age=180`)**

```json
{
  "stations": [
    {
      "id": "center",
      "name": "New Delhi Central",
      "sector": "Core Urban",
      "latitude": 28.6139,
      "longitude": 77.209,
      "usAqi": 168,
      "indiaAqi": 214,
      "pm25": 94.2,
      "pm10": 152.0,
      "no2": 48.5,
      "o3": 36.1,
      "distanceKm": 0,
      "source": "live-open-meteo"
    }
  ]
}
```

---

## 4. Cleaner Nearby Places

### `GET /api/places/cleaner`

Discovers nearby parks, gardens, and nature reserves via OpenStreetMap Overpass (falling back to regional open-air sectors if throttled) and sorts them from lowest to highest live PM2.5.

**Query Parameters**: `lat` (required), `lon` (required), `name` (optional).

**Response (`200 OK`, `Cache-Control: public, max-age=300`)**

```json
{
  "places": [
    {
      "id": "osm-12345",
      "name": "Lodhi Gardens",
      "kind": "Urban Park",
      "latitude": 28.5931,
      "longitude": 77.2197,
      "distanceKm": 2.5,
      "usAqi": 148,
      "indiaAqi": 184,
      "pm25": 82.4,
      "bestTimeWindow": "13:00 – 16:00 (Peak mixing)",
      "source": "live-open-meteo"
    }
  ]
}
```

---

## 5. Cleaner Route Comparison

### `POST /api/routes/compare`

Fetches up to 3 street-network route alternatives from OSRM and samples live Open-Meteo PM2.5 along each corridor to rank routes by estimated inhaled PM2.5 (`µg`).

**Request Body**

```json
{
  "originLat": 28.6139,
  "originLon": 77.209,
  "destLat": 28.5931,
  "destLon": 77.2197,
  "mode": "cycling"
}
```

- `mode`: `"cycling" | "foot" | "driving"` (default `"cycling"`)
- Distance must be between `0.2 km` and `120 km`; otherwise returns HTTP `422`.

**Response (`200 OK`)**

```json
{
  "routes": [
    {
      "id": "route-1",
      "label": "Cleanest Air Corridor",
      "tier": "cleanest",
      "distanceKm": 3.4,
      "durationMin": 12,
      "avgPm25": 78.2,
      "avgUsAqi": 162,
      "avgIndiaAqi": 161,
      "estimatedInhaledUg": 28.2,
      "exposureDeltaPct": -14,
      "coordinates": [[28.6139, 77.209]],
      "dataProvenance": "live-osrm-open-meteo"
    }
  ]
}
```

---

## 6. Global City Search

### `GET /api/cities/search?q=<query>`

Searches global locations via Open-Meteo Geocoding with curated featured-city fallback.

- `q`: string, `2` to `80` characters.

**Response (`200 OK`, `Cache-Control: public, max-age=3600`)**

```json
{
  "results": [
    {
      "id": "geo-1261481",
      "name": "New Delhi",
      "region": "Delhi",
      "country": "India",
      "latitude": 28.63576,
      "longitude": 77.22445
    }
  ]
}
```

---

## 7. AI Tailored Household Action Plan

### `POST /api/assistant/plan`

Generates a structured 9-item action plan (3 low-emission routines, 3 indoor air hacks, 3 sustainable alternatives) grounded in live pollutants and the household profile.

**Request Body**: Validated by `aiPlanRequestSchema` (`cityName`, `country`, `usAqi`, `indiaAqi`, `pollutants`, `safeWindowLabel`, `profile`, `communityHouseholds`).

**Status Codes**:
- `200 OK` — Returns structured `AiTailoredPlan` JSON (`winterSmogBrief`, `immediateHealthAlert`, `lowEmissionRoutines`, `indoorAirHacks`, `sustainableAlternatives`, `communityMultiplierNote`, `generatedAt`, `model`)
- `400 Bad Request` — Schema validation failure
- `429 Too Many Requests` — Rate limit or upstream quota exceeded
- `503 Service Unavailable` — `GEMINI_API_KEY` not configured or upstream unavailable

---

## 8. ATMOS AI Environmental Copilot Chat

### `POST /api/assistant/chat`

Answers user questions grounded in live telemetry and household profile with structured reasoning.

**Request Body**: Validated by `aiChatRequestSchema`:
- `question` (2–600 chars)
- `history` (up to 8 prior turns, each ≤1500 chars)
- `context` (`cityName`, `usAqi`, `indiaAqi`, `pm25`, optional `pm10`/`no2`/`o3`/`windSpeedKmh`/`source`/`cleanerNearbySummary`, `safeWindowLabel`, `profile`)

**Response (`200 OK`)**

```json
{
  "reply": "...",
  "insight": {
    "verdict": "CAUTION",
    "recommendation": "...",
    "confidence": "High",
    "summary": "...",
    "supportingData": ["..."],
    "relevantPollutants": ["PM2.5", "NO2"],
    "suggestedActions": ["..."],
    "timeContext": "...",
    "dataProvenance": "..."
  },
  "model": "gemini-3.1-flash-lite"
}
```
