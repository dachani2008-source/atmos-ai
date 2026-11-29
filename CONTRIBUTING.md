# Contributing to ATMOS — Urban Air Quality Intelligence

Thank you for your interest in contributing to **ATMOS**! Contributions from first-time open-source contributors, students, environmental scientists, accessibility advocates, and experienced full-stack engineers are all warmly welcome.

Before participating, please read our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Beginner-Friendly First Contributions

If this is your first contribution to ATMOS, these areas are great places to start:

- **Documentation & Examples**: Clarify setup steps, improve API examples in `docs/api-documentation.md`, or add regional air-quality context.
- **Accessibility Polish**: Audit keyboard focus order, screen-reader labels, or high-contrast visibility in both standard 6-tier and `CB-Safe` (Deuteranopia) modes.
- **Unit & Security Tests**: Expand test coverage in `src/domain/aqi.test.ts`, `src/domain/impact.test.ts`, `server/cache.test.ts`, and `server/security.test.ts`.
- **Curated Cities & Action Catalog**: Add well-researched cities to `src/domain/cities.ts` or evidence-backed household interventions to `src/domain/impact.ts`.
- **Bug Triage**: Reproduce reported issues and add minimal test cases.

Look for issues labeled `good first issue` or `help wanted` on [GitHub Issues](https://github.com/dachani2008-source/intelligent-aqi/issues).

---

## Step-by-Step Contribution Workflow

### 1. Fork the Repository

1. Visit https://github.com/dachani2008-source/intelligent-aqi.
2. Click **Fork** in the top-right corner to create your own copy under your GitHub account.

### 2. Clone Your Fork Locally

```bash
git clone https://github.com/<your-github-username>/intelligent-aqi.git
cd intelligent-aqi
git remote add upstream https://github.com/dachani2008-source/intelligent-aqi.git
```

### 3. Install Dependencies

ATMOS commits a `bun.lock` lockfile. Using **Bun 1.x** alongside **Node.js 22+** guarantees exact lockfile reproducibility:

```bash
bun install --frozen-lockfile
```

> **Using npm instead of Bun?** Because `vite@8` declares an optional peer range for `esbuild@^0.27 || ^0.28` while `devDependencies` currently pins `esbuild@^0.25.0`, plain `npm install` may halt with an `ERESOLVE` peer warning. Install with:
> ```bash
> npm install --legacy-peer-deps
> ```

### 4. Configure Local Environment Variables

```bash
cp .env.example .env
```

- Adding a `GEMINI_API_KEY` enables the ATMOS AI Copilot and Action Planner locally.
- Live AQI telemetry, geospatial maps, cleaner routes, forecasts, and Recharts analytics work **without** an API key.
- **Never commit `.env`** (it is ignored by `.gitignore`).

### 5. Run the Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. Verify the Express API is healthy at `http://localhost:3000/api/health`.

### 6. Create a Feature Branch

Sync with `upstream/main` and create a focused branch:

```bash
git fetch upstream
git checkout -b feat/short-description upstream/main
```

Recommended branch prefixes:
- `feat/...` — new feature or enhancement
- `fix/...` — bug fix
- `docs/...` — documentation update
- `test/...` — unit or security tests
- `a11y/...` — accessibility improvement

### 7. Verify Quality, Tests & Production Build

Before committing, run all three repository verification commands and confirm they pass with zero errors:

```bash
npm run lint   # Strict TypeScript type-checking (tsc --noEmit)
npm test       # Domain math, palette, cache & security tests
npm run build  # Production Vite build check
```

### 8. Commit & Open a Pull Request

```bash
git status
git add <changed-files>
git commit -m "feat: concise summary of your change"
git push -u origin feat/short-description
```

Open a Pull Request on https://github.com/dachani2008-source/intelligent-aqi/pulls targeting `main`, and complete all sections of the [Pull Request template](.github/PULL_REQUEST_TEMPLATE.md).

---

## Engineering & Review Standards

- **TypeScript Strictness**: Avoid `any`; place shared client/server types in `src/domain/types.ts`.
- **Security by Default**: Keep API keys strictly on the Express server, validate every new `/api/*` input with Zod in `server/security.ts`, construct outbound URLs via allowlisted builders, and avoid raw HTML string rendering (`innerHTML`, `dangerouslySetInnerHTML`, raw Leaflet HTML strings).
- **Inclusive Design**: Preserve WCAG 2.2 AA contrast, support both the standard 6-tier palette and the Deuteranopia `CB-Safe` palette, and keep accessible HTML table toggles paired with Recharts visualizations.
- **Honest Data Provenance**: Clearly distinguish live measured API data from modeled projections or offline seasonal baselines.

---

## Reporting Bugs or Requesting Features

- **Bug Report**: Use [`.github/ISSUE_TEMPLATE/bug_report.yml`](.github/ISSUE_TEMPLATE/bug_report.yml)
- **Feature Request**: Use [`.github/ISSUE_TEMPLATE/feature_request.yml`](.github/ISSUE_TEMPLATE/feature_request.yml)
- **Questions**: Use [`.github/ISSUE_TEMPLATE/question.yml`](.github/ISSUE_TEMPLATE/question.yml)
- **Security Vulnerabilities**: Never open a public issue — follow [`SECURITY.md`](SECURITY.md)

Thank you for helping make clean-air intelligence accessible to everyone!
