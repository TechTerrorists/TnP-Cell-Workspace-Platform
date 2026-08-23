from fastapi import APIRouter, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from uuid import UUID

from app.core.auth_context import auth_context
from app.core.db import service_transaction
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.models.email_policy import BootstrapRequest, BootstrapStatus, EmailPolicy
from app.repositories.institution import (
    has_any_memberships,
    insert_bootstrap_membership,
    load_email_policy,
    save_email_policy,
)

router = APIRouter(prefix="/setup", tags=["setup"])

bearer_scheme = HTTPBearer(auto_error=False)

_FIRST_ADMIN_ROLE = "tpc_super_admin"


@router.get("/status")
async def bootstrap_status() -> BootstrapStatus:
    configured = await load_email_policy() is not None
    members = await has_any_memberships()
    return BootstrapStatus(bootstrap_required=not (configured or members))


@router.post("/bootstrap")
async def bootstrap(
    request: BootstrapRequest,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    if credentials is None:
        raise UnauthorizedError("Missing bearer token")

    if not await bootstrap_status().bootstrap_required:
        raise ConflictError(
            "This instance is already bootstrapped",
            code="ALREADY_BOOTSTRAPPED",
        )

    claims = auth_context.verify(credentials.credentials)
    try:
        user_id = UUID(str(claims["sub"]))
    except (KeyError, ValueError) as exc:
        raise UnauthorizedError("Token subject is not a valid user id") from exc

    email = claims.get("email")
    admin_rule = next(
        (
            rule
            for rule in request.domains
            if _FIRST_ADMIN_ROLE in rule.expected_roles
            and email is not None
            and rule.match(email) is not None
        ),
        None,
    )
    if admin_rule is None:
        raise ForbiddenError(
            f"Bootstrap requires signing in with an official email on a "
            f"domain that allows the '{_FIRST_ADMIN_ROLE}' role",
            details={
                "admin_capable_suffixes": [
                    r.suffix
                    for r in request.domains
                    if _FIRST_ADMIN_ROLE in r.expected_roles
                ]
            },
        )

    policy = EmailPolicy(require_official_email=True, domains=request.domains)
    await save_email_policy(policy)

    async with service_transaction() as conn:
        await insert_bootstrap_membership(conn, user_id, _FIRST_ADMIN_ROLE)

    return {
        "bootstrapped": True,
        "user_id": str(user_id),
        "role": _FIRST_ADMIN_ROLE,
        "email_policy": policy.model_dump(mode="json"),
    }
