# DCA Planner

Full-stack DCA (Dollar-Cost Averaging) calculator that saves plans. It is Frank's round 2 assignment for Kasetsart Investment Club (KIC), Software Engineer recruitment 2027.

Read before changing things:
- `docs/ASSIGNMENT.md`: what KIC requires and what is still to do. Check it before adding or removing a feature.
- `docs/DESIGN.md`: why the UI looks and behaves this way. Check it before any UI change.
- `README.md`: setup, API and calculation rules, written for the reviewers.

## Working with Frank

- Reply in Thai when he writes in Thai. Keep technical terms, code and commands in English. UI copy is Thai; code, comments and README are English.
- He must be able to explain every line in an interview. Prefer the plain solution, and after each change say what changed and why in a few sentences.
- Never write the "Fixed manually by me" line in the README's AI usage log. Only Frank knows what he fixed. Do add real AI mistakes found while working here.
- Do not commit or push unless he asks.

## Commands

```bash
# backend, from backend/ (Python 3.11+)
python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
python -m pytest

# frontend, from frontend/ (Node 22.12+ or 20.19+)
npm ci
npm run dev        # http://localhost:5173, proxies /api to :8000
npm test
npm run build      # also type-checks
```

Before calling a change done: run pytest, `npm test` and `npm run build`. For UI changes also look at the page at 1440, 1024, 390 and 320 px wide, with no horizontal scroll.

## Map

```text
backend/app/
  calculator.py   pure maths; no HTTP, no DB
  schemas.py      Pydantic request rules and response shapes
  repository.py   all SQL
  database.py     connection per request, table creation; SQLite, or Postgres when DATABASE_URL or POSTGRES_URL is set
  routes.py       the 5 endpoints
  main.py         app setup; every error becomes one JSON shape
api/index.py      Vercel entrypoint; vercel.json and root requirements.txt are for the deployment
frontend/src/
  App.tsx         all state and API calls
  api.ts          fetch wrapper, ApiError, Thai error messages
  validation.ts   form rules
  format.ts       number formatting
  components/     CalculatorForm, Summary, GrowthChart, YearlyTable, SavedPlans
  styles.css      all styles; colours are variables in :root
```

## Rules that keep it correct

- **All money maths happens on the backend.** The assignment requires it. The frontend only formats numbers and derives differences or percentages for display.
- **Validation lives in two places.** Change `schemas.py` and `validation.ts` together, plus both test files and the README table. The backend has the final say.
- **`types.ts` mirrors `schemas.py`.** Change them together.
- **Saving recalculates from the inputs.** Extra fields are rejected, so a client cannot send its own totals.
- **`range` is computed on read and never stored.** Old rows in the database keep working because of this. `RANGE_SPREAD_PCT = 2` is our own what-if choice, not market data. Do not describe it as a probability.
- **Monthly rate is `(1 + annual)^(1/12) - 1`**, with contributions at the end of each month. Reference case: 10,000 + 5,000 a month, 10 years, 8% gives 610,000 / 312,210.62 / 922,210.62.
- **The chart shows `view`, not the form.** `view.input` is what produced the chart, so saving always matches what is on screen even after the form is edited.

## Traps already hit

- FastAPI's defaults accept `"100"`, `true` and `Infinity`. Keep `strict=True` and `allow_inf_nan=False`.
- The default validation error echoes the input, so `NaN` turns into a 500. Our handler in `main.py` must never return the rejected value.
- FastAPI answers invalid input with 422. We return 400, as the assignment suggests.
- An id above 64 bits raises `OverflowError` in SQLite, hence the bound on `PlanId`.
- A flex child with `flex: 1` collapses when its row turns into a column on phones (this broke the plan-name input).
- 100% for 50 years gives numbers too long to print. `baht()` and `short()` handle it, so use them for every amount.

## Scope

Deployed on Vercel + Supabase free tiers (Frank's request). The connection string lives only in Vercel's environment: `POSTGRES_URL`, set by the Supabase integration (`DATABASE_URL` also works). No login, Docker, ORM, state library, UI kit or chart library. None is required and each one is more to explain. Ask Frank before adding a dependency or a feature outside `docs/ASSIGNMENT.md`.

Never commit `.env` files, credentials or `*.db`.
