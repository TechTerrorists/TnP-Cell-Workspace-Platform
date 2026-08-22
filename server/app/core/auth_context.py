from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncConnection

from app.core.db import user_connection
from app.core.exceptions import ForbiddenError, NotAMemberError, UnauthorizedError
from app.core.security import RequestPrincipal, TokenVerifier
from app.repositories.memberships import load_membership_context


class AuthContext:
    """Single source of truth for authentication and authorization.

    Encapsulates Supabase JWT verification, membership resolution, RBAC
    assertions, and opening user-scoped (RLS-enforced) connections. The
    rest of the app imports the module-level `auth_context` instance —
    nothing else constructs verifiers or touches claims.
    """

    def __init__(self, verifier: TokenVerifier | None = None) -> None:
        self._verifier = verifier or TokenVerifier()

    def verify(self, token: str) -> dict[str, Any]:
        return self._verifier.verify(token)

    async def resolve_principal(self, token: str) -> RequestPrincipal:
        claims = self.verify(token)
        try:
            user_id = UUID(str(claims["sub"]))
        except (KeyError, ValueError) as exc:
            raise UnauthorizedError("Token subject is not a valid user id") from exc

        async with user_connection(user_id) as conn:
            ctx = await load_membership_context(conn, user_id)

        if not ctx["roles"]:
            raise NotAMemberError(
                "Authenticated user has no memberships at this institution"
            )

        return RequestPrincipal(
            user_id=user_id,
            roles=ctx["roles"],
            department_ids=ctx["department_ids"],
            student_id=ctx["student_id"],
            company_id=ctx["company_id"],
            email=claims.get("email"),
        )

    @staticmethod
    def require_any_role(principal: RequestPrincipal, *roles: str) -> None:
        if not principal.has_any_role(*roles):
            raise ForbiddenError(
                "Requires one of the following roles",
                details={"required_roles": sorted(roles)},
            )

    @staticmethod
    def assert_department_access(
        principal: RequestPrincipal, department_id: UUID
    ) -> None:
        if not principal.has_department_access(department_id):
            raise ForbiddenError("No access to this department")

    @staticmethod
    def assert_student(principal: RequestPrincipal) -> UUID:
        if principal.student_id is None:
            raise ForbiddenError(
                "Caller is not linked to a student profile",
                code="FORBIDDEN_NOT_A_STUDENT",
            )
        return principal.student_id

    @staticmethod
    def assert_recruiter(principal: RequestPrincipal) -> UUID:
        if principal.company_id is None:
            raise ForbiddenError(
                "Caller is not linked to a company recruiter profile",
                code="FORBIDDEN_NOT_A_RECRUITER",
            )
        return principal.company_id

    @asynccontextmanager
    async def connection_for(
        self, principal: RequestPrincipal
    ) -> AsyncIterator[AsyncConnection]:
        """RLS-enforced connection acting as this principal."""
        async with user_connection(principal.user_id) as conn:
            yield conn


auth_context = AuthContext()


def get_auth_context() -> AuthContext:
    return auth_context
