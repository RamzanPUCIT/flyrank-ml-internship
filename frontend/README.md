# Kiryana Store Dashboard (Frontend AI Engineering capstone)

**Live preview:** https://ramzanpucit.github.io/flyrank-ml-internship/dashboard/ (GitHub Pages, rebuilt by CI on every push to `main`)

A web dashboard for the people who run my family's grocery store, Shahbaz General & Grocery Store
(شہباز کریانہ سٹور). It is the frontend for my Backend capstone,
[Kiryana Store Manager](https://github.com/RamzanPUCIT/kiryana-store-manager) (FastAPI).

Capstone direction: **FE3, an internal tool for a real operator.**

## Planned screens

- **Today**: sales total, low-stock alerts, udhaar (credit) owed
- **Inventory**: search, add and edit products, stock levels
- **New bill**: paste a WhatsApp-style order in Urdu, Roman Urdu or English, get a draft bill to check
- **Udhaar khata**: customer credit balances and payments
- **Reports**: download Urdu + English PDF reports

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Vitest + Testing Library

## Run locally

Prerequisites: Node.js LTS (20+), npm, and a running
[Kiryana Store Manager](https://github.com/RamzanPUCIT/kiryana-store-manager) backend.

```bash
cd frontend
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev                  # http://localhost:3000
npm test                     # Vitest + Testing Library
npm run build:pages          # static export to out/ for GitHub Pages
```

> `.env.example` and the API client arrive with the capstone skeleton (FE-04).

Status: Next.js app scaffolded (routes are placeholders). Settings form works (FE-03), component playground at `/playground` (FE-05). Assistant rules live in [AGENTS.md](AGENTS.md).
