# Assignment checklist

Summary of the KIC Software Engineer round 2 brief (DCA Planner & Saver). The original PDF wins if anything here disagrees. The PDF gives no deadline, so check the recruitment email.

## Requirements

| # | Requirement | Where | Status |
|---|---|---|---|
| 1 | REST endpoint taking lump sum (optional), monthly amount, years, annual return | `POST /api/calculate` | done |
| 1 | Calculate on the server; return principal, profit, total and yearly breakdown | `calculator.py` | done |
| 2 | Save a named plan with its results | `POST /api/plans` | done |
| 2 | List saved plans and open one in full | `GET /api/plans`, `GET /api/plans/{id}` | done |
| 2 | Delete a plan | `DELETE /api/plans/{id}` | done |
| 3 | Form connected to the API | `CalculatorForm.tsx` | done |
| 3 | Summary metrics plus a chart or yearly table | `Summary`, `GrowthChart`, `YearlyTable` | done (both) |
| 3 | Saved plans list, loading and error states | `SavedPlans.tsx`, `App.tsx` | done |
| 4 | Reject negative, invalid zero and non-numeric input on both sides; 400 without crashing | `schemas.py`, `main.py`, `validation.ts` | done |
| 4 | No `.env` or credentials in git | `.gitignore` | done |
| 5 | Use at least one AI tool and understand all the code | README | needs Frank |

0% return and an empty lump sum are valid on purpose. A monthly amount of 0 is not.

## Still to do

- [ ] Frank: read the code and be ready to explain it (questions below)
- [x] Frank: fill in "Fixed manually by me" in the README's AI usage log, keep the log to 3 to 5 lines, remove the TODO comment
- [x] `git init`, first commit, push to a **public** GitHub repository
- [x] Clone into an empty folder and follow the README exactly
- [x] Record a 1 to 2 minute demo: calculate, save, refresh, delete, try invalid input (narrated with macOS text-to-speech)
- [x] Google Drive folder with the video and the GitHub link, shared as "Anyone with the link can view", checked signed out
- [ ] Frank: send the Drive folder link to KIC

## Likely interview questions

1. Why not `annual / 12` for the monthly rate?
2. Why does saving recalculate instead of trusting the browser's result?
3. Why 400 rather than FastAPI's 422, and what did `NaN` break?
4. Why SQLite without an ORM? What would change for many users?
5. Why store `yearly_breakdown` as JSON instead of a second table?
6. Where does the ±2% range come from, and what does it not tell you?
7. Why validate twice?
8. What did the AI get wrong, and how did you notice?
9. Why SQLite locally but Postgres when deployed, and how does the same SQL run on both?
10. Without login, what can an attacker still do, and what limits it? (README, Security)
11. Why did moving the function to Singapore make requests about 9 times faster?

## Not asked for, so not built

Login (the PDF says "No Login Required"; instead, saving stops at 1,000 plans so the free database cannot be filled), editing a plan, and inflation-adjusted value. (Deployment was not asked for either; Frank asked for it later, so it is on Vercel + Supabase free tiers.) Inflation is the most useful extra for long plans but needs another input.
