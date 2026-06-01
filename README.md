# TenderIntel AU

> AI-powered Australian Government tender intelligence platform

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org)
[![Fastify](https://img.shields.io/badge/Fastify-5-green)](https://fastify.dev)
[![Gemini](https://img.shields.io/badge/Gemini-2.5-blue)](https://ai.google.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-blue)](https://postgresql.org)

TenderIntel AU gives Australian businesses a decisive edge when competing for government contracts. It monitors AusTender in real time, scores opportunities with AI, analyses supplier margins, and cross-references tender requirements against a database of 15 major contractors.

## Features

- **Live tender monitoring** — 75+ open federal tenders from AusTender via Playwright crawler
- **AI scoring** — 6-dimension fit scoring (category, value, compliance, geo, competitive, agency) via Gemini
- **Deep detail extraction** — conditions for participation, contact details, ATM type, timeframe
- **Supplier cross-reference** — AI matches tender requirements against 15 major AU contractors with gap analysis
- **Bid pipeline** — Kanban from Spotted → Won/Lost
- **AI chat assistant** — Google ADK agent deployed to Vertex AI Agent Engine
- **Report generation** — bid decision memos, deep-dive analysis, competitor intelligence

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, Tailwind CSS, TypeScript |
| Backend | Fastify 5, TypeScript, Node 22 |
| AI | Google Gemini 2.5 Flash, Google ADK |
| Database | PostgreSQL 17 + pgvector |
| Crawler | Python, Playwright (Chromium) |
| Deployment | Docker Compose, GCP Vertex AI |

## Quick Start

```bash
git clone https://github.com/flak3dd/tenderintel
cd tenderintel
cp .env.example .env
# Add your GOOGLE_API_KEY to .env

# Start API + dashboard
npm install
npm run dev

# Ingest live tender data
cd packages/crawler
python3 ingest.py --detail --max-pages 5

# AI agent playground
cd packages/agent
agents-cli playground
```

## Project Structure

```
packages/
├── api/          Fastify REST API (port 3001)
├── dashboard/    Next.js dashboard (port 3000)
├── crawler/      Playwright + Scrapy crawlers
├── db/           PostgreSQL schema + migrations
└── agent/        Google ADK agent (Vertex AI)
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/tenders` | List tenders with filters |
| GET | `/api/tenders/:id` | Tender detail + AI score |
| POST | `/api/analysis/requirements/:id` | Extract requirements with AI |
| POST | `/api/analysis/match/:id` | Match suppliers to tender |
| POST | `/api/ingest/run` | Trigger live data crawl |
| GET | `/api/dashboard/metrics` | Platform KPIs |
| POST | `/api/agent/chat` | Chat with AI bid assistant |

## Environment Variables

```env
DATABASE_URL=postgresql://tenderintel:tenderintel@localhost:5432/tenderintel
GOOGLE_API_KEY=your_gemini_api_key
ANTHROPIC_API_KEY=optional_claude_key
API_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## License

MIT
