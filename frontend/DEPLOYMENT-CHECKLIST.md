# Deployment checklist

| Check | Status |
|---|---|
| `npm run lint`, `npx tsc --noEmit`, `npm test` pass locally and in CI | ✅ |
| `npm run build` and `npm run build:pages` succeed in CI | ✅ |
| Live URL loads every route with no console errors (checked in Chrome, 375px and 1280px) | ✅ |
| No secrets in the repo or the build; `.env*` ignored; API key only user-entered at runtime | ✅ |
| axe WCAG 2.1 AA: 0 violations on all main screens | ✅ |
| Lighthouse mobile ≥ 90 in every category (98 / 100 / 100 / 100) | ✅ |
| Failure states designed: empty order, nothing matched, unknown items, low stock, AI down/429/timeout → offline parser, storage blocked, route error boundary (`app/error.tsx`) | ✅ |
| `/health` shows build commit and time; backend check when configured | ✅ |
| README explains run, architecture, AI and limits | ✅ |

## Monitoring

- `/health` page (commit + build time) to confirm what is live.
- GitHub Actions history for every build; Pages deploy history under the repo's Environments.

## Rollback

The site is the `docs/dashboard` folder on `main`. To roll back: `git revert <bad commit>` and push; CI rebuilds and republishes in about 2 minutes. Each CI run also keeps the build as an artifact (`dashboard-preview-<sha>`).

Signed off: Muhammad Ramzan, December 2026
