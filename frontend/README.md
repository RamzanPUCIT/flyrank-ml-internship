# Kiryana Store Dashboard

**Live:** https://ramzanpucit.github.io/flyrank-ml-internship/dashboard/ · Frontend AI Engineering capstone (FlyRank AI)

A small dashboard for the people behind the counter of my family's grocery store, Shahbaz General & Grocery Store
(شہباز کریانہ سٹور). Customers send orders on WhatsApp in English, Urdu or Roman Urdu ("2 kilo cheeni, do anday").
Today someone reads each message, finds the prices and writes the bill by hand. Here you paste the message, the app
drafts the bill (with Claude when an API key is set), you check it and save it. Stock goes down, udhaar (credit) is tracked.

| Screen | What it does |
|---|---|
| Today | Sales today, items at or below the low-stock threshold, total udhaar owed; empty states point to the next action |
| New bill | Paste an order → AI/offline draft → edit quantities, remove lines, see unknown items and stock warnings → save (cash or udhaar) |
| Inventory | Search in English / Roman Urdu / Urdu, edit stock |
| Udhaar khata | Balances per customer, record payments (cannot pay more than is owed) |
| Reports | All bills, CSV download (opens in Excel, UTF-8 for Urdu), print |
| Settings | Store details (validated form) and the optional Anthropic API key |

## Run it (under 5 minutes)

```bash
git clone https://github.com/RamzanPUCIT/flyrank-ml-internship && cd flyrank-ml-internship/frontend
npm install && npm run dev        # http://localhost:3000
```

Other scripts: `npm test` (Vitest, 46 tests) · `npm run coverage` · `npm run lint` · `npm run build:pages` (static export for GitHub Pages).
No env vars are needed. `.env.example` lists the optional `NEXT_PUBLIC_API_URL` for the FastAPI backend health check.

## Architecture

```
app/                 routes (Server Components); each screen renders one client view
components/
  StoreProvider      React context: loads/saves store data in localStorage (try/catch, falls back to seed data)
  NewBillView …      one client view per screen; Ui.tsx holds shared button/empty/skeleton pieces
  StateButton        async button with loading/success/error motion (used for "Draft the bill")
lib/
  catalog.ts         seed products: price in paisa, Urdu name, aliases customers really write
  orderParser.ts     offline parser + validateAiLines() that checks any AI answer against the catalogue
  aiParser.ts        Claude call (tool use = structured output) with timeout and fallback
  store.ts           pure functions: addBill (reduces stock), addPayment, balances, todaySales
  money.ts           formatRupees(): money is integer paisa everywhere
tests/               Vitest + Testing Library (queries by role/label)
playground/, /motion component exercises from FE-05 and the micro-interactions assignment
```

Data lives in the browser (localStorage) so the demo works on a static host with no server. The FastAPI backend
([kiryana-store-manager](https://github.com/RamzanPUCIT/kiryana-store-manager)) is the next step for shared, multi-device data.

## AI integration

- **Job:** turn a messy WhatsApp order into bill lines that exist in the catalogue. It is not a chatbot; the output is a draft bill a person approves.
- **How:** `lib/aiParser.ts` calls the Claude Messages API (`claude-haiku-5-5`) with the catalogue (id, English, Urdu, aliases) and a forced tool call `draft_bill`, whose JSON schema is `{ items: [{ productId, qty, source }], unmatched: [] }`.
- **Prompt (system):** "You turn grocery orders from a small Pakistani shop's WhatsApp into bill lines… Only use productId values from the catalogue. Never invent products or prices. If a line does not match, put it in unmatched." Prices are never taken from the model; they come from the catalogue.
- **Why tool use:** structured output means no free-text parsing, and every line is re-checked by `validateAiLines()` (unknown ids, qty ≤ 0 or > 999 are dropped and reported).
- **Fails safely:** no key, timeout (15 s), 429, network error or an empty answer → the offline rule parser runs instead and the screen says which engine read the order and why.
- **Key handling:** the key is optional, entered in Settings, kept only in that browser's localStorage and sent only to api.anthropic.com. Nothing secret is in the repo or the build.

## Testing, accessibility, performance

- 46 tests pass; coverage of `components/`, `lib/`, `playground/`: **70.6% lines, 67.6% statements** (`npm run coverage`). The AI route is mocked; tests never call the real API.
- axe-core (WCAG 2.1 A/AA) on Today, Inventory, New bill, Udhaar, Reports, Settings: **0 violations** after fixes.
- Lighthouse, mobile, `/bills/new/`: **Performance 98, Accessibility 100, Best practices 100, SEO 100.**
- **Improvement from the audit:** axe flagged Reports: the "udhaar" badge text failed contrast and the side-scrolling table could not be reached by keyboard. I changed the badge to dark text with an amber border and made both table wrappers focusable regions with a label.
- CI (`.github/workflows/frontend-ci.yml`): lint, typecheck, tests, both builds on every push; publishes to Pages from `main`.

Screenshots: [new bill](docs/capstone/cap-bill-375.png) · [today](docs/capstone/cap-today-375.png) · [reports](docs/capstone/cap-reports-375.png)

## Known limitations and next steps

- Data is per browser; two counters cannot share it yet → connect the FastAPI backend.
- The browser holds the API key → move the Claude call behind the backend (or a Next.js route on Vercel) before real use.
- The offline parser only knows the aliases in the catalogue; misspellings it has not seen go to "Not understood".
- English UI with Urdu product names; a full Urdu (RTL) UI is planned (and the hand-built tabs need RTL arrow keys, see `playground/NOTES.md`).

See also: [DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md) · [REFLECTION.md](REFLECTION.md) · [AGENTS.md](AGENTS.md) (rules for AI assistants) · [WORKFLOW.md](WORKFLOW.md)

MIT licence.
