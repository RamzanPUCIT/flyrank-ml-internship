# Rules for AI coding assistants (frontend/)

Read this before changing anything in `frontend/`. It applies to any assistant
(Claude Code, Cursor, Codex, Gemini CLI, Copilot).

## What this is

Kiryana Store Dashboard: an internal tool for the staff of one small grocery store.
Users are not technical, often on a phone, and some read Urdu more easily than English.
The data comes from the Kiryana Store Manager FastAPI backend.

## Stack

- Next.js App Router, TypeScript (`strict: true`), Tailwind CSS
- Server Components by default; add `"use client"` only where a component needs state or events
- Tests: Vitest + React Testing Library (unit), Playwright (later, end to end)
- Node LTS, npm (no yarn/pnpm lockfiles)

## Conventions

- Folder layout: `app/` routes, `components/` shared UI, `lib/` API client and helpers, `tests/`
- Component files in PascalCase (`StockTable.tsx`), helpers in camelCase (`formatRupees.ts`)
- Money is stored and passed as integer paisa; format only at the edge with `formatRupees()`
- Every text the user reads lives in one place per screen so it can be translated to Urdu later
- Urdu text: `lang="ur" dir="rtl"` on the element, Noto Nastaliq Urdu font
- No component libraries for core widgets until FE-05 is done; build modal/tabs by hand first

## Accessibility rules (not optional)

- Every interactive element works with the keyboard; visible focus ring on everything
- Use real `<button>`, `<a>`, `<label>`; no clickable `<div>`
- Form errors are linked to their input with `aria-describedby`
- Check every screen at 375px and 1280px wide

## Git

- Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:` with scope `frontend`
- Small commits, one change each; never commit `.env` files or API keys
- No AI tool names in commit messages, authors or trailers

## Learned in the FE-03 drill

- Keep form state as the strings the inputs hold; convert to numbers only after validation.
  Never `parseInt(e.target.value)` in `onChange` (it turned `2.5` into `2` and empty into `NaN`).
- Put validation rules in a pure function in `lib/` with a table test per example from the spec;
  the component only displays the result.
- Phone numbers: accept `03XX XXXXXXX`, `03XX-XXXXXXX`, `+923XXXXXXXXX` and store them as `+923XXXXXXXXX`.
- No `alert()`/`confirm()`: show errors under the field and results in a `role="status"` region,
  and move focus to the first invalid field.
- `localStorage` can throw and does not exist on the server: read it after mount and wrap every call in `try/catch`.
- Do not read refs during render (the `react-hooks/refs` lint rule fails the build check); focus by id in event handlers.

## Before you say a task is done

1. `npm run lint` and `npm test` pass
2. You opened the page and checked it, not just compiled it
3. You list what you did not verify

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
