"""Error handling: every error leaves the API in the { success, data, message } shape.

FastAPI answers validation errors with 422 and a list of details; the Express
API answers 400 with one readable message, and the frontend shows that
message in a toast. The handlers here keep the Express behaviour.
"""

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.schemas import failure

logger = logging.getLogger(__name__)


class ApiError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def _field_name(loc: tuple[Any, ...]) -> str:
    # loc looks like ("body", "title") or ("query", "priority")
    parts = [str(part) for part in loc if part not in ("body", "query", "path")]
    return ".".join(parts)


def validation_message(error: dict[str, Any]) -> str:
    """Turns the first Pydantic error into one short sentence."""
    kind = error.get("type", "")
    field = _field_name(tuple(error.get("loc", ())))
    ctx = error.get("ctx") or {}

    if kind == "json_invalid":
        return "Request body is not valid JSON"
    if not field and kind in ("model_attributes_type", "dict_type", "model_type"):
        return "Request body must be a JSON object"
    if kind == "string_too_short" and ctx.get("min_length", 1) > 1:
        return f"{field} must be at least {ctx['min_length']} characters"
    if kind == "missing" or kind == "string_too_short":
        return f"{field} is required"
    if kind == "string_too_long":
        return f"{field} must be at most {ctx.get('max_length')} characters"
    if kind == "value_error" and field == "email":
        return "email must be a valid email address"
    if kind == "enum":
        return f"{field} must be one of: {ctx.get('expected', '')}".replace("'", "")
    if kind in ("greater_than_equal", "less_than_equal"):
        return f"{field} must be between 0 and 100"
    if kind in ("int_type", "int_parsing", "int_from_float"):
        return f"{field} must be a whole number"
    if kind == "string_type":
        return f"{field} must be text"
    if kind == "null_field":
        return error["msg"]
    return (
        f"{field}: {error.get('msg', 'is invalid')}"
        if field
        else error.get("msg", "Invalid request")
    )


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content=failure(exc.message))

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else {}
        return JSONResponse(status_code=400, content=failure(validation_message(first)))

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        # An unknown path or method is a 404 "Route not found", as in Express.
        if exc.status_code in (404, 405):
            return JSONResponse(status_code=404, content=failure("Route not found"))
        return JSONResponse(status_code=exc.status_code, content=failure(str(exc.detail)))

    @app.exception_handler(Exception)
    async def _unexpected_error(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error", exc_info=exc)
        return JSONResponse(status_code=500, content=failure("Internal server error"))
