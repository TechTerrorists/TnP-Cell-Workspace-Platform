from __future__ import annotations

import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncConnection

from app.core.db import service_connection
from app.core.exceptions import ConflictError
from app.engine.predicates import PREDICATE_REGISTRY
from app.core.exceptions import ApiError


class PolicyValidationError(ApiError):
    status_code = 422
    code = "POLICY_VALIDATION_FAILED"


def _validate_condition(node: dict, path: str = "condition") -> None:
    if not isinstance(node, dict):
        raise PolicyValidationError(f"{path}: node must be an object")
    op = node.get("op")
    if op in ("AND", "OR"):
        children = node.get("children")
        if not isinstance(children, list) or not children:
            raise PolicyValidationError(f"{path}: {op} requires a children list")
        for i, child in enumerate(children):
            _validate_condition(child, f"{path}.children[{i}]")
        return
    if op == "NOT":
        children = node.get("children")
        if not isinstance(children, list) or len(children) != 1:
            raise PolicyValidationError(f"{path}: NOT requires exactly one child")
        _validate_condition(children[0], f"{path}.children[0]")
        return

    predicate = node.get("predicate")
    if predicate not in PREDICATE_REGISTRY:
        raise PolicyValidationError(
            f"{path}: unknown predicate {predicate!r}",
        )
    if predicate in ("cgpa", "attendance_percent", "active_backlog_count",
                     "current_offer_tier", "new_ctc_multiplier",
                     "applied_count_in_tier", "days_since_last_rejection"):
        if "value" not in node:
            raise PolicyValidationError(f"{path}.{predicate}: missing 'value'")
    if predicate == "reservation_category_in" and not isinstance(node.get("categories"), list):
        raise PolicyValidationError(f"{path}: 'categories' must be a list")
    if predicate == "department_code_in" and not isinstance(node.get("codes"), list):
        raise PolicyValidationError(f"{path}: 'codes' must be a list")
    if predicate == "within_window" and ("start" not in node or "end" not in node):
        raise PolicyValidationError(f"{path}: within_window needs start and end")


_LIST_SQL = text(
    """
    select id, season, rule_key, version, trigger, scope, condition,
           action, on_fail_action, reason_code, is_active, created_at
    from public.policies
    where (:season is null or season = :season)
    order by rule_key, version desc
    """
)

_GET_SQL = text(
    """
    select id, season, rule_key, version, trigger, scope, condition,
           action, on_fail_action, reason_code, is_active, created_at
    from public.policies
    where id = :id
    """
)

_INSERT_SQL = text(
    """
    insert into public.policies
        (season, rule_key, trigger, scope, condition,
         action, on_fail_action, reason_code)
    values
        (:season, :rule_key, :trigger,
         cast(:scope as jsonb), cast(:condition as jsonb),
         :action, :on_fail_action, :reason_code)
    returning id, season, rule_key, version, trigger, scope, condition,
              action, on_fail_action, reason_code, is_active
    """
)


async def list_policies(
    conn: AsyncConnection, season: str | None
) -> list[dict]:
    result = await conn.execute(_LIST_SQL, {"season": season})
    return [dict(r) for r in result.mappings().all()]


async def create_policy(conn: AsyncConnection, data: dict) -> dict:
    _validate_condition(data["condition"])
    try:
        result = await conn.execute(
            _INSERT_SQL,
            {
                **data,
                "scope": json.dumps(data.get("scope") or {}),
                "condition": json.dumps(data["condition"]),
            },
        )
    except IntegrityError as exc:
        if "policies_season_rule_key_version_key" in str(exc):
            raise ConflictError(
                f"Rule {data['rule_key']!r} v1 already exists for season "
                f"{data['season']}",
                code="POLICY_VERSION_EXISTS",
            ) from exc
        raise
    return dict(result.mappings().one())


async def get_policy(conn: AsyncConnection, policy_id: str) -> dict | None:
    result = await conn.execute(_GET_SQL, {"id": policy_id})
    row = result.mappings().one_or_none()
    return dict(row) if row else None


async def update_policy(
    conn: AsyncConnection, policy_id: str, data: dict
) -> dict | None:
    if "condition" in data:
        _validate_condition(data["condition"])

    sets = []
    params: dict = {"id": policy_id}

    for field in ("action", "on_fail_action", "reason_code", "scope", "condition", "is_active"):
        if field in data:
            val = data[field]
            if field in ("scope", "condition"):
                sets.append(f"{field} = cast(:{field} as jsonb)")
                params[field] = json.dumps(val)
            else:
                sets.append(f"{field} = :{field}")
                params[field] = val

    if not sets:
        return await get_policy(conn, policy_id)

    sets.append("updated_at = now()")
    sql = text(f"update public.policies set {', '.join(sets)} where id = :id returning *")
    result = await conn.execute(sql, params)
    row = result.mappings().one_or_none()
    return dict(row) if row else None


async def deactivate_policy(conn: AsyncConnection, policy_id: str) -> bool:
    result = await conn.execute(
        text("update public.policies set is_active = false, updated_at = now() where id = :id"),
        {"id": policy_id},
    )
    return result.rowcount > 0


async def active_apply_policies(season: str) -> list[dict]:
    async with service_connection() as conn:
        result = await conn.execute(
            text(
                """
                select p.id, p.rule_key, p.scope, p.condition, p.action,
                       p.on_fail_action, p.reason_code
                from public.policies p
                where p.season = :season
                  and p.is_active
                  and p.trigger in ('student_apply_attempt', 'drive_publish')
                """
            ),
            {"season": season},
        )
        return [dict(r) for r in result.mappings().all()]
