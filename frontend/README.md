# Kiryana Store Dashboard (Frontend AI Engineering capstone)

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
```

> The app is scaffolded in FE-04 (capstone skeleton). Until then these commands are the plan, not working code.

Status: setup (FE-01). No app code yet. Assistant rules live in [AGENTS.md](AGENTS.md).
