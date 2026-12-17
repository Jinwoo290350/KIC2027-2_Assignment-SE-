"""App setup. Every error leaves the API in one shape:

{"error": {"message": "...", "fields": {"years": "..."}}}
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from .database import init_db
from .routes import router

logger = logging.getLogger("dca")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="DCA Planner API", lifespan=lifespan)
app.include_router(router)


def error_response(status: int, message: str, fields: dict[str, str] | None = None):
    return JSONResponse({"error": {"message": message, "fields": fields or {}}}, status)


@app.exception_handler(RequestValidationError)
async def on_invalid_request(_: Request, exc: RequestValidationError):
    """Answer 400 instead of FastAPI's default 422.

    The default body also echoes the rejected input. NaN is not valid JSON, so
    echoing it crashes the response with a 500. Only send our own messages.
    """
    fields: dict[str, str] = {}
    for error in exc.errors():
        # loc is e.g. ("body", "years"). Malformed JSON gives ("body", <position>).
        name = error["loc"][-1]
        if isinstance(name, str) and name != "body":
            fields.setdefault(name, error["msg"])
    return error_response(400, "Invalid input", fields)


@app.exception_handler(HTTPException)
async def on_http_error(_: Request, exc: HTTPException):
    return error_response(exc.status_code, str(exc.detail))


@app.exception_handler(Exception)
async def on_unexpected_error(_: Request, exc: Exception):
    logger.error("Unhandled error", exc_info=exc)
    return error_response(500, "Internal server error")
