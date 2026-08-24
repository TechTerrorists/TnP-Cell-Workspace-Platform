from typing import Annotated
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.auth_context import AuthContext, auth_context, get_auth_context
from app.core.exceptions import UnauthorizedError
from app.core.security import RequestPrincipal

bearer_scheme = HTTPBearer(auto_error=False)


async def get_principal(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    auth: AuthContext = Depends(get_auth_context),
) -> RequestPrincipal:
    if credentials is None:
        raise UnauthorizedError("Missing bearer token")
    return await auth.resolve_principal(credentials.credentials)


Principal = Annotated[RequestPrincipal, Depends(get_principal)]
AuthCtx = Annotated[AuthContext, Depends(get_auth_context)]


def require_roles(*roles: str):
    def dependency(principal: Principal) -> RequestPrincipal:
        auth_context.require_any_role(principal, *roles)
        return principal

    return Depends(dependency)


RequireAdminRoles = require_roles("platform_admin", "tpc_super_admin")

AdminPrincipal = Annotated[RequestPrincipal, RequireAdminRoles]


async def get_current_student(principal: Principal) -> UUID:
    return auth_context.assert_student(principal)


CurrentStudent = Annotated[UUID, Depends(get_current_student)]


async def get_current_recruiter(principal: Principal) -> UUID:
    return auth_context.assert_recruiter(principal)


CompanyScope = Annotated[UUID, Depends(get_current_recruiter)]
