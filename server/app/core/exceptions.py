from typing import Any

from fastapi import Request
from fastapi.responses import JSONResponse


class ApiError(Exception):
    status_code: int = 400
    code: str = "BAD_REQUEST"

    def __init__(
        self,
        message: str,
        *,
        code: str | None = None,
        status_code: int | None = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code
        if status_code is not None:
            self.status_code = status_code
        self.details = details


class UnauthorizedError(ApiError):
    status_code = 401
    code = "AUTH_INVALID_TOKEN"


class NotAMemberError(ApiError):
    status_code = 403
    code = "AUTH_NO_MEMBERSHIP"


class ForbiddenError(ApiError):
    status_code = 403
    code = "FORBIDDEN"


class EmailDomainNotAllowedError(ApiError):
    status_code = 403
    code = "AUTH_EMAIL_DOMAIN_NOT_ALLOWED"


class EmailRoleMismatchError(ApiError):
    status_code = 403
    code = "AUTH_EMAIL_ROLE_MISMATCH"


class ConflictError(ApiError):
    status_code = 409
    code = "CONFLICT"


class NotFoundError(ApiError):
    status_code = 404
    code = "NOT_FOUND"


def _error_payload(error: ApiError) -> dict:
    body: dict[str, Any] = {"code": error.code, "message": error.message}
    if error.details is not None:
        body["details"] = error.details
    return {"error": body}


def register_exception_handlers(app) -> None:

    @app.exception_handler(ApiError)
    async def handle_api_error(_: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(exc),
        )
