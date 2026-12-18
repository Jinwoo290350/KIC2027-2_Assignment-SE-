# DCA Planner

Plan a Dollar-Cost Averaging investment, see how it compounds year by year, and save plans to compare later.

![DCA Planner](docs/screenshots/desktop.png)

**Live demo:** https://kic-dca-planner.vercel.app

![System architecture](docs/architecture.png)

## Run locally

Requirements: Python 3.11+ and Node.js 22.12+ (or 20.19+). No `.env` file, account or database server is needed.

**1. Backend** (http://127.0.0.1:8000, interactive docs at `/docs`)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**2. Frontend** (http://localhost:5173), in a second terminal

```bash
cd frontend
npm ci
npm run dev
```

The SQLite file `backend/dca.db` is created on first start. Set `DCA_DB_PATH` to store it elsewhere.

**Tests**

```bash
cd backend && python -m pytest       # calculation, API, validation, persistence
cd frontend && npm test              # form validation
cd frontend && npm run build         # type check + production build
```

## API

| Method | Path | Purpose | Success | Errors |
|---|---|---|---|---|
| POST | `/api/calculate` | Calculate without saving | 200 | 400 |
| POST | `/api/plans` | Calculate and save a named plan | 201 | 400, 409 when 1,000 plans are stored |
| GET | `/api/plans` | List saved plans, newest first | 200 | |
| GET | `/api/plans/{id}` | One plan with its yearly breakdown | 200 | 400, 404 |
| DELETE | `/api/plans/{id}` | Delete a plan | 204 | 400, 404 |

```bash
curl -X POST http://127.0.0.1:8000/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"initial_amount": 10000, "monthly_amount": 5000, "years": 10, "annual_return_pct": 8}'
```

```text
{"total_principal": 610000.0, "total_profit": 312210.62, "total_value": 922210.62,
 "yearly_breakdown": [{"year": 1, "principal": 70000.0, "profit": 2969.43, "value": 72969.43}, ...],
 "range": {"low_return_pct": 6.0, "high_return_pct": 10.0, "low_values": [...], "high_values": [...]}}
```

| Field | Rule |
|---|---|
| `initial_amount` | optional, 0 to 100,000,000 |
| `monthly_amount` | more than 0, up to 100,000,000 |
| `years` | whole number, 1 to 50 |
| `annual_return_pct` | 0 to 100 |
| `name` (plans only) | 1 to 100 characters after trimming |

Every error has the same shape: `{"error": {"message": "Invalid input", "fields": {"years": "..."}}}`.

The form checks the same rules before sending (`frontend/src/validation.ts`) and shows a message under each bad field. The backend checks again and has the final say: strings such as `"100"`, booleans, `NaN`, `Infinity` and unknown fields get 400, never a crash.

## Try it

1. Press **คำนวณ** to calculate. The summary, chart and yearly table update.
2. Type a plan name and press **บันทึกแผน**. It appears under **แผนที่บันทึกไว้**.
3. Refresh the page. The plan is still there, because it is stored in SQLite.
4. Open the plan, then press **ลบ** and **ยืนยันลบ**.
5. Enter `-5` or leave the monthly amount empty. The form blocks it. Sending it straight to the API returns 400:

```bash
curl -i -X POST http://127.0.0.1:8000/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"monthly_amount": -5, "years": 10, "annual_return_pct": 8}'
```

## How the return is calculated

- The annual return is treated as an effective rate: `monthly = (1 + annual)^(1/12) - 1`. With `annual / 12`, an "8%" plan would actually grow 8.3% a year.
- Each monthly contribution is added at the end of the month, after that month's growth.
- `range` repeats the calculation at 2 percentage points below and above the expected return (never below 0%). These are what-if cases, not a probability forecast.
- The return is constant. Fees, tax and inflation are not included.

## Deployment (free tiers)

The live app runs on **Vercel** (Hobby) with **Supabase** Postgres (Free). Locally nothing changes: SQLite, no account, no `.env`.

| Piece | Where | How |
|---|---|---|
| Frontend | Vercel CDN | `vercel.json` builds `frontend/` and serves `frontend/dist`; hashed files in `/assets/` are cached for a year |
| API | one Vercel Python function, Singapore (`sin1`) | `/api/*` is rewritten to `api/index.py`, which imports the same FastAPI app; it runs next to the database |
| Database | Supabase Postgres, Singapore | used when `DATABASE_URL` or `POSTGRES_URL` is set; the Supabase integration for Vercel sets `POSTGRES_URL` |
| Keep-alive | Vercel Cron, daily | calls `GET /api/plans`, because Supabase pauses a free project after about a week without database activity |

Why not SQLite in production: a serverless function has no disk that survives between requests, so saved plans would disappear. `database.py` picks Postgres when `DATABASE_URL` is set; `repository.py` keeps one set of SQL for both, because the only difference (`:name` versus `%(name)s` placeholders) is translated in one place. The table has row level security on with no policies, so Supabase's public REST API cannot read it; the app connects as the database owner.

`requirements.txt` at the root is what Vercel installs for the function. `backend/requirements.txt` is for local runs and tests.

To deploy your own copy: import this repository on vercel.com (preset **Other**), connect a Supabase project to it through Supabase's Vercel integration (it sets `POSTGRES_URL`), and redeploy. You can instead set `DATABASE_URL` to the **Transaction pooler** connection string yourself. The connection string is never committed.

## Security

The brief says no login is required, so anyone with the link can save, open and delete any plan. Within that:

| Threat | What stops it |
|---|---|
| Bad or forged input (`"100"`, `NaN`, negative, extra fields such as `total_value`) | strict Pydantic schemas; extra fields rejected; totals always recalculated on the server |
| SQL injection | every value is a bound parameter; no SQL is built from input |
| Leaking internals | errors return one fixed JSON shape, never the rejected value or a stack trace |
| XSS | React escapes all text; the CSP allows scripts, styles, fonts and requests from this site only |
| Clickjacking (framing the delete button) | `frame-ancestors 'none'` and `X-Frame-Options: DENY` |
| Cross-site requests | no CORS headers, so other sites cannot call `DELETE`; a form or `text/plain` post gets 400 because the API only accepts JSON |
| A script filling the free database | saving stops at 1,000 plans with 409 and a Thai message; deleting a plan makes room |
| Database reached through Supabase's public Data API | RLS on, no policies, and `anon` / `authenticated` have no grants on `plans` |
| Secrets | the connection string lives only in Vercel's environment; `.env` and `*.db` are git-ignored; nothing secret is in the frontend bundle |

Headers are set in `vercel.json` (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`); Vercel adds HSTS. `npm audit` and the OSV database report no known vulnerabilities in the pinned versions.

On Supabase, after the table exists:

```sql
revoke all on table public.plans from anon, authenticated;
revoke all on sequence public.plans_id_seq from anon, authenticated;
```

## Tech stack and why

- **FastAPI + Pydantic**: validation rules sit next to the types, and `/docs` comes for free.
- **SQLite (standard library `sqlite3`)**: data survives restarts and reviewers have nothing to set up. One table does not need an ORM.
- **Postgres on Supabase, only when deployed**: free, and it keeps data between serverless requests. Plain SQL through `psycopg`, still no ORM.
- **React + TypeScript + Vite**: typed API responses, and the dev proxy avoids CORS configuration.
- **Hand-written SVG chart**: two lines and a band with a tooltip, in one component, so there is no chart library to load or learn.

```text
backend/app/    calculator.py (maths) · schemas.py (validation) · repository.py (SQL)
                database.py (SQLite or Postgres) · routes.py · main.py (setup, error handling)
api/index.py    Vercel entrypoint for the same FastAPI app
frontend/src/   api.ts · validation.ts · App.tsx (state) · components/
```

Saving recalculates on the server, so totals sent by a client are never stored. Stored plans keep the result from the day they were saved.

## AI usage log

- **Tool:** Claude, for the UI design, scaffolding, backend and frontend code, tests and this README.
- **AI mistake, validation:** FastAPI's defaults accepted `"100"`, `true` and `Infinity`, and `NaN` crashed the error response with a 500. Fixed with strict types and a custom 400 handler, covered by tests.
- **AI mistake, UI:** the plan-name box collapsed on phones, and extreme totals overflowed the headline. Both were found by checking screenshots.
- **AI mistake, deployment:** left the API in Vercel's default US region while the database was in Singapore (2.2 s per request), and missed Supabase's default table grants to its public roles. Both were found by measuring and probing the live site.
- **Fixed manually by me:** rejected the AI's full-width staircase chart because it had no value axis and read as decoration, and redirected it to a line chart with a real value axis, based on what established calculators show.
