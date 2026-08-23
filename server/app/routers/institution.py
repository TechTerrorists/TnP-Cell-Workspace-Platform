from fastapi import APIRouter

from app.core.deps import Principal, require_roles
from app.models.email_policy import EmailPolicy
from app.repositories.institution import load_email_policy, save_email_policy

router = APIRouter(prefix="/institution", tags=["institution"])


@router.get(
    "/email-policy",
    dependencies=[require_roles("platform_admin", "tpc_super_admin")],
)
async def get_email_policy(principal: Principal) -> dict:
    policy = await load_email_policy()
    return {
        "configured": policy is not None,
        "policy": policy.model_dump(mode="json") if policy else None,
    }


@router.put(
    "/email-policy",
    dependencies=[require_roles("platform_admin", "tpc_super_admin")],
)
async def update_email_policy(policy: EmailPolicy, principal: Principal) -> dict:
    await save_email_policy(policy)
    return {"updated": True, "policy": policy.model_dump(mode="json")}
