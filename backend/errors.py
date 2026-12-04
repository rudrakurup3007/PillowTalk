"""One error envelope for every failure: {"error": {"code", "message", "fields?"}}"""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from starlette.exceptions import HTTPException as StarletteHTTPException


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        self.status, self.code, self.message, self.fields = status, code, message, fields


def envelope(status: int, code: str, message: str, fields: dict | None = None) -> JSONResponse:
    body = {"error": {"code": code, "message": message}}
    if fields:
        body["error"]["fields"] = fields
    return JSONResponse(status_code=status, content=body)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api(_: Request, e: ApiError):
        return envelope(e.status, e.code, e.message, e.fields)

    @app.exception_handler(RequestValidationError)
    async def _val(_: Request, e: RequestValidationError):
        fields: dict[str, str] = {}
        for err in e.errors():
            loc = [str(p) for p in err.get("loc", []) if p not in ("body", "query")]
            key = loc[-1] if loc else "request"
            msg = err.get("msg", "Invalid value")
            fields.setdefault(key, msg.removeprefix("Value error, "))
        return envelope(422, "validation_error", "Please check the highlighted fields.", fields)

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, e: StarletteHTTPException):
        code = {404: "not_found", 405: "method_not_allowed", 401: "unauthorized"}.get(e.status_code, "http_error")
        msg = {404: "Resource not found.", 405: "Method not allowed."}.get(e.status_code, str(e.detail))
        return envelope(e.status_code, code, msg)

    @app.exception_handler(OperationalError)
    async def _db(_: Request, e: OperationalError):
        return envelope(503, "database_unavailable", "Database is unavailable.")

    @app.exception_handler(Exception)
    async def _any(_: Request, e: Exception):
        return envelope(500, "internal_error", "Something went wrong.")
