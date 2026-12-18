"""Vercel entrypoint. Every /api/* request runs the same FastAPI app as locally."""

import sys
from pathlib import Path

# The app lives in backend/app; make it importable as `app` like it is locally.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402, F401  (Vercel serves this `app`)

# A serverless function may not run FastAPI's startup hook, so create the table here.
# CREATE TABLE IF NOT EXISTS makes this safe on every cold start.
init_db()
