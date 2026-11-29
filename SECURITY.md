# Security Policy

## Supported Versions

Security updates are applied to the latest commit on the default branch (`main`).

| Version / Branch | Supported |
| --- | --- |
| `main` (latest) | Yes |
| Older snapshots | No |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

Instead, please report suspected vulnerabilities privately using one of the following methods:

1. **GitHub Private Vulnerability Reporting** (recommended): Navigate to the repository's **Security** tab → **Advisories** → **Report a vulnerability** (once enabled by the repository maintainer).
2. **Direct Maintainer Contact**: `[INSERT SECURITY CONTACT EMAIL OR LINK]`

### What to Include

To help us reproduce and resolve the issue quickly, please include:

- A clear description of the vulnerability and its potential impact.
- Affected files, API endpoints, or configuration parameters.
- Step-by-step reproduction instructions or a minimal proof of concept.
- Suggested mitigations or patches, if available.

### Response Expectations

- Maintainers aim to acknowledge receipt of private reports promptly and work with reporters on a coordinated disclosure timeline before publishing details.
- Please allow reasonable time for investigation and remediation prior to public disclosure.

---

## Implemented Security Controls

ATMOS incorporates the following defense-in-depth safeguards in the current codebase:

- **Server-Side Secret Isolation**: `GEMINI_API_KEY` is consumed strictly on the Express backend (`server/geminiService.ts`) and is never exposed to client-side code or `/api/health`.
- **Runtime Schema Validation & Sanitization**: Every API query and JSON payload is validated using Zod schemas with control-character stripping and length bounds (`server/security.ts`), plus a `32kb` JSON request size cap (`server.ts`).
- **SSRF Allowlisting**: Outbound requests to Open-Meteo, OSRM, and Overpass are built through allowlisted URL builders with strict finite geographic bounds (`-90..90`, `-180..180`).
- **Rate Limiting**: Per-IP sliding-window rate limiters guard telemetry routes (90 req/min) and AI routes (15 req/min) with bounded in-memory tracking.
- **HTTP Security Headers**: Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, and disables `X-Powered-By`.
- **Prompt-Injection Delimiting**: User inputs and telemetry are wrapped in structured XML-style delimiters and explicitly marked as untrusted data in system instructions.

---

## Deployment Security Checklist

When self-hosting ATMOS in production:

- Store `GEMINI_API_KEY` exclusively in your platform's secret manager — never commit `.env` files.
- Terminate TLS/HTTPS via a reverse proxy (e.g., Cloud Run, Nginx, Caddy, Cloudflare) and configure Express `trust proxy` if running behind a trusted load balancer.
- Run `npm audit` periodically to monitor transitive dependency advisories.
