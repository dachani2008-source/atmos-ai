# Security Policy

## Supported Versions

Security updates are applied to the latest commit on the default branch (`main`).

| Version / Branch | Supported |
| --- | --- |
| `main` (latest) | Yes |
| `v1.0.x` | Yes |
| Older snapshots | No |

---

## Reporting a Vulnerability

**Please do not disclose security vulnerabilities, exploit details, or suspected credential leaks in public GitHub issues, discussions, or pull requests.**

### Primary Method: GitHub Private Vulnerability Reporting

Please submit reports confidentially via GitHub's Private Vulnerability Reporting flow:

- **Direct Advisory Form**: https://github.com/dachani2008-source/intelligent-aqi/security/advisories/new
- Or open the repository **Security** tab → **Advisories** → **Report a vulnerability**.

> **For Repository Administrators (Enabling Private Reporting)**:
> If the link above is not yet active, enable it once in GitHub:
> 1. Open **Settings** on `https://github.com/dachani2008-source/intelligent-aqi`.
> 2. Navigate to **Code security** (or **Code security and analysis**).
> 3. Click **Enable** next to **Private vulnerability reporting**.

### Fallback Method (If Private Reporting Is Temporarily Unavailable)

If the Private Vulnerability Reporting form is not yet enabled on the repository:

1. Open a minimal GitHub issue titled `[Security]: Request for private security contact` containing **no vulnerability details, payloads, or affected endpoints**.
2. A maintainer will enable Private Vulnerability Reporting or coordinate a private channel before you share technical details.

### What to Include in Your Private Report

- A clear summary of the issue and potential impact.
- Affected files, API routes, or configuration parameters.
- Minimal, reproducible steps or proof of concept.
- Any recommended remediation or patch ideas.

### Disclosure Expectations

- Maintainers aim to acknowledge private reports promptly and coordinate a remediation timeline before any public advisory is published.
- Please refrain from public disclosure until a fix is released or coordinated with the maintainer.

---

## Implemented Security Controls

ATMOS enforces the following verified safeguards in the current codebase:

- **Server-Side Secret Isolation**: `GEMINI_API_KEY` is read exclusively in `server/geminiService.ts` via `process.env` and is never bundled into `dist/` or returned by `/api/health` (which exposes only a boolean `aiConfigured` flag).
- **Strict Input Validation & Size Limits**: Every `/api/*` query and JSON body is validated with Zod 4 schemas (`server/security.ts`) with ASCII control-character stripping, length bounds, and a `32kb` Express JSON payload cap (`server.ts`).
- **Outbound Request Allowlisting**: Outbound HTTP requests to Open-Meteo, Overpass, and OSRM are constructed exclusively via allowlisted URL builders with strict finite geographic bounds (`-90..90`, `-180..180`).
- **Safe Map Tooltip Rendering**: Leaflet marker and route tooltips in `src/components/LiveAirMap.tsx` use DOM `textContent` nodes instead of raw HTML string interpolation to prevent HTML injection.
- **Rate Limiting**: Sliding-window per-IP rate limiters protect telemetry routes (`90 req/min`) and AI routes (`15 req/min`) with bounded in-memory client buckets (`maxTrackedClients: 2000`).
- **Same-Origin CORS Default**: Express does not attach wildcard `Access-Control-Allow-Origin: *` headers; browsers enforce Same-Origin Policy for API routes by default.
- **HTTP Security Headers**: Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), payment=(), usb=()`, `X-DNS-Prefetch-Control: off`, and disables `X-Powered-By`.
- **Prompt-Injection Boundaries**: User questions and telemetry passed to Gemini are delimited inside structured XML-style tags (`<household_context>`, `<live_air_context>`, `<user_question>`) and explicitly marked as untrusted data.

---

## Deployment Security Checklist

When self-hosting ATMOS in production:

- Inject `GEMINI_API_KEY` solely through your hosting provider's secret manager — never commit `.env`.
- Terminate TLS/HTTPS behind a trusted reverse proxy (e.g., Cloud Run, Cloudflare, Nginx, Caddy). Note that the rate limiter inspects `X-Forwarded-For`; when exposed directly to the public internet without a trusted proxy stripping spoofed headers, place ATMOS behind a reverse proxy that overwrites `X-Forwarded-For`.
- Run `bun audit` (matching `bun.lock`) or `npm audit` (if maintaining `package-lock.json`) regularly to monitor dependency advisories.
