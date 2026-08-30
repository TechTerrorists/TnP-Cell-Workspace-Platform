from uuid import UUID

from fastapi import APIRouter, Query

from app.core.db import user_connection
from app.core.deps import AdminPrincipal, Principal
from app.core.exceptions import NotFoundError
from app.models.drive import PolicyIn, PolicyUpdate
from app.repositories import policies as policies_repo

router = APIRouter(tags=["policies"])


def _serialize_policy(r: dict) -> dict:
    return {
        "id": str(r["id"]),
        "season": r["season"],
        "rule_key": r["rule_key"],
        "version": r["version"],
        "trigger": r["trigger"],
        "scope": r["scope"],
        "condition": r["condition"],
        "action": r["action"],
        "on_fail_action": r["on_fail_action"],
        "reason_code": r["reason_code"],
        "is_active": r["is_active"],
        "created_at": r.get("created_at").isoformat() if r.get("created_at") else None,
    }


@router.get("/policies")
async def list_policies(
    principal: Principal,
    season: str | None = Query(default=None),
) -> list[dict]:
    async with user_connection(principal.user_id) as conn:
        rows = await policies_repo.list_policies(conn, season)
    return [_serialize_policy(r) for r in rows]


@router.get("/policies/{policy_id}")
async def get_policy(principal: Principal, policy_id: str) -> dict:
    async with user_connection(principal.user_id) as conn:
        row = await policies_repo.get_policy(conn, policy_id)
    if not row:
        raise NotFoundError("Policy not found")
    return _serialize_policy(row)


@router.post("/policies", status_code=201)
async def create_policy(body: PolicyIn, admin: AdminPrincipal) -> dict:
    async with user_connection(admin.user_id) as conn:
        row = await policies_repo.create_policy(
            conn,
            {
                "season": body.season,
                "rule_key": body.rule_key,
                "trigger": body.trigger,
                "scope": body.scope,
                "condition": body.condition,
                "action": body.action,
                "on_fail_action": body.on_fail_action,
                "reason_code": body.reason_code,
            },
        )
    return _serialize_policy(row)


@router.patch("/policies/{policy_id}")
async def update_policy(
    body: PolicyUpdate, admin: AdminPrincipal, policy_id: str
) -> dict:
    async with user_connection(admin.user_id) as conn:
        existing = await policies_repo.get_policy(conn, policy_id)
        if not existing:
            raise NotFoundError("Policy not found")
        data = body.model_dump(exclude_unset=True)
        row = await policies_repo.update_policy(conn, policy_id, data)
    return _serialize_policy(row)


@router.delete("/policies/{policy_id}", status_code=204)
async def deactivate_policy(admin: AdminPrincipal, policy_id: str) -> None:
    async with user_connection(admin.user_id) as conn:
        existing = await policies_repo.get_policy(conn, policy_id)
        if not existing:
            raise NotFoundError("Policy not found")
        await policies_repo.deactivate_policy(conn, policy_id)
