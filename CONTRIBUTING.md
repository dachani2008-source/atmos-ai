# Contributing to ATMOS — Urban Air Quality Intelligence

Thank you for your interest in contributing to **ATMOS**! We welcome bug reports, accessibility improvements, unit tests, documentation updates, and new environmental intelligence features from contributors of all experience levels.

Before participating, please review our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Ways to Contribute

- **Report bugs** using the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.yml).
- **Suggest enhancements** using the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.yml).
- **Improve accessibility** (keyboard navigation, screen-reader labels, colorblind-safe contrast).
- **Expand tests** for domain calculations (`src/domain/*.test.ts`) and API security (`server/*.test.ts`).
- **Enhance documentation** in `README.md` or `docs/`.

---

## Development Setup

1. Fork the repository on GitHub and clone your fork locally:

   ```bash
   git clone https://github.com/<your-username>/<repo-name>.git
   cd <repo-name>
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Add a `GEMINI_API_KEY` if you are working on AI copilot or action-plan endpoints. Live telemetry, maps, routes, and analytics work without an API key.

4. Start the local full-stack dev server:

   ```bash
   npm run dev
   ```

---

## Branch & Commit Guidelines

- Create a descriptive branch from `main`:
  - `feat/<short-description>` for new features
  - `fix/<short-description>` for bug fixes
  - `docs/<short-description>` for documentation changes
  - `test/<short-description>` for test additions
- Write clear, concise commit messages (Conventional Commits style recommended, e.g., `feat: add PM10 threshold breakdown`, `fix: handle empty OSRM geometry`).
- Keep pull requests focused on a single concern so they are easy to review.

---

## Code Quality & Verification Checklist

Before opening a pull request, run all checks locally and ensure they pass cleanly:

```bash
npm run lint   # Strict TypeScript type-checking (tsc --noEmit)
npm test       # Domain & server security test suites
npm run build  # Production Vite bundle check
```

### Engineering Standards

- **TypeScript Strictness**: Avoid `any`; export shared interfaces in `src/domain/types.ts`.
- **Security First**: Never expose API keys to the client bundle. Validate all new Express inputs with Zod schemas in `server/security.ts` and construct outbound URLs using allowlisted builders.
- **Accessibility**: Maintain WCAG 2.2 AA contrast, never communicate severity with color alone (support both standard 6-tier and colorblind-safe palettes), and pair analytical charts with accessible table alternatives.
- **Honest Data Provenance**: Clearly distinguish measured live API readings from modeled estimates or fallback baselines.

---

## Pull Request Process

1. Push your branch to your fork and open a Pull Request against `main`.
2. Fill out the [Pull Request template](.github/PULL_REQUEST_TEMPLATE.md) completely, including testing notes and screenshots for UI changes.
3. Ensure the GitHub Actions CI workflow passes (`lint`, `test`, `build`).
4. Respond constructively to review feedback.

Thank you for helping make clean-air intelligence accessible to everyone!
