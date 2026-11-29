## Summary

<!-- Briefly describe what this pull request changes and why. -->

Related Issue: #

---

## Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Accessibility / UI polish
- [ ] Documentation update
- [ ] Refactor / performance / security hardening
- [ ] Tests / CI

---

## Verification & Testing

Run the following commands locally and check off those completed:

- [ ] `npm run lint` (`tsc --noEmit` passes with zero errors)
- [ ] `npm test` (domain & server security test suites pass)
- [ ] `npm run build` (production Vite bundle compiles cleanly)
- [ ] Verified in browser (desktop & mobile viewports, standard & CB-Safe palettes if UI changed)

### Screenshots / Recordings (if UI changed)

<!-- Attach before/after screenshots for visual changes. -->

---

## Security & Open-Source Checklist

- [ ] No API keys, credentials, or `.env` files are included in this PR.
- [ ] Any new API endpoints validate inputs with Zod (`server/security.ts`) and enforce safe bounds.
- [ ] Data provenance remains transparent (measured telemetry vs. modeled estimates clearly labeled).
- [ ] Relevant docs (`README.md`, `docs/`) are updated if behavior or endpoints changed.
