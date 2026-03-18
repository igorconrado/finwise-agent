# finwise-agent

AI-powered financial analysis agent built with Node.js, TypeScript and Claude API.

## What it does
Upload a CSV with your monthly transactions and let the agent:
1. Categorize every transaction automatically
2. Detect spending patterns and anomalies
3. Generate personalized insights in Portuguese
4. Wait for your review and approval (human-in-the-loop)
5. Produce a final financial report with approved insights

## Tech Stack
- Node.js 20 + TypeScript
- Express 5
- Prisma ORM + PostgreSQL
- Anthropic Claude API
- Bull + Redis (async queue)
- Docker + Docker Compose
- Jest + Supertest

## Getting Started

### Running locally
```bash
git clone https://github.com/igorconrado/finwise-agent
cd finwise-agent
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
npm install
npx prisma migrate dev
npm run dev
```

### Running with Docker
```bash
cp .env.example .env
docker-compose up
```

## CSV Format
```csv
date,description,amount,type
2026-03-01,Salário,5000,INCOME
2026-03-05,Aluguel,1200,EXPENSE
```

A sample file is available at `sample-data/transactions.csv`

## API Flow

```
1. POST /api/auth/register     → get token
2. POST /api/upload            → upload CSV (month + year)
3. POST /api/analysis/:id/run  → trigger AI analysis
4. GET  /api/analysis/:id      → review generated insights
5. POST /api/analysis/:id/insights/bulk-review → approve/reject insights
6. POST /api/analysis/:id/report → generate final report
```

## Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login |

### Upload
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/upload | Upload CSV (multipart, auth required) |

### Analysis
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/analysis | List analyses |
| GET | /api/analysis/:id | Get analysis with insights |
| POST | /api/analysis/:id/run | Trigger AI pipeline |
| PATCH | /api/analysis/:id/insights/:insightId/review | Review single insight |
| POST | /api/analysis/:id/insights/bulk-review | Bulk review insights |

### Report
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/analysis/:id/report | Generate final report |

## Environment Variables
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/finwise
ANTHROPIC_API_KEY=your-key-here
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-minimum-32-chars
JWT_EXPIRATION=86400000
PORT=3000
```

## Note on AI Integration
This project uses mock AI responses by default. To enable real Claude AI analysis,
add your ANTHROPIC_API_KEY to .env. The mock service uses keyword-based
categorization and template insights — swap it for the real Claude API calls
in src/agent/agent.service.ts when ready.

## Running Tests
```bash
npm test
```
