from uuid import UUID

from fastapi import APIRouter, Query

from app.core.db import user_connection
from app.core.deps import AdminPrincipal, Principal
from app.models.drive import PolicyIn
from app.repositories import policies as policies_repo

router = APIRouter(tags=["policies"])


@router.get("/policies")
async def list_policies(
    principal: Principal,
    season: str | None = Query(default=None),
) -> list[dict]:
    async with user_connection(principal.user_id) as conn:
        rows = await policies_repo.list_policies(conn, season)
    return [
        {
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
        }
        for r in rows
    ]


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
    return {"id": str(row["id"]), "rule_key": row["rule_key"], "version": row["version"]}
