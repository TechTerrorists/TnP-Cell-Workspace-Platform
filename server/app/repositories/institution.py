import json
import time
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection

from app.core.db import service_connection, service_transaction
from app.models.email_policy import EmailPolicy

_SETTINGS_SQL = text(
    "select settings from public.institution_settings order by provisioned_at limit 1"
)

_UPSERT_SETTINGS_SQL = text(
    """
    insert into public.institution_settings (name, settings)
    values (:name, cast(:settings as jsonb))
    on conflict ((true)) do update
        set settings = cast(:settings as jsonb),
            updated_at = now()
    returning settings
    """
)

_HAS_MEMBERSHIPS_SQL = text("select exists (select 1 from public.memberships)")

_INSERT_MEMBERSHIP_SQL = text(
    """
    insert into public.memberships (user_id, role)
    select :user_id, :role
    where not exists (
        select 1 from public.memberships
        where user_id = :user_id
          and role = :role
          and department_id is null
    )
    """
)

_EMAIL_POLICY_KEY = "email_policy"
_CACHE_TTL_SECONDS = 60.0
_NO_POLICY = object()

_cache: dict[str, Any] = {"value": _NO_POLICY, "loaded_at": 0.0}


def invalidate_email_policy_cache() -> None:
    _cache["value"] = _NO_POLICY
    _cache["loaded_at"] = 0.0


async def load_raw_settings() -> dict[str, Any]:
    async with service_connection() as conn:
        row = (await conn.execute(_SETTINGS_SQL)).scalar_one_or_none()
    return dict(row) if row else {}


async def load_email_policy() -> EmailPolicy | None:
    now = time.monotonic()
    cached = _cache["value"]
    if cached is not _NO_POLICY and now - _cache["loaded_at"] < _CACHE_TTL_SECONDS:
        return None if cached is None else cached

    settings = await load_raw_settings()
    raw = settings.get(_EMAIL_POLICY_KEY)
    policy: EmailPolicy | None = None
    if isinstance(raw, dict) and raw.get("domains"):
        policy = EmailPolicy.model_validate(raw)

    _cache["value"] = policy
    _cache["loaded_at"] = now
    return policy


async def save_email_policy(policy: EmailPolicy) -> None:
    settings = await load_raw_settings()
    settings[_EMAIL_POLICY_KEY] = policy.model_dump(mode="json")

    async with service_transaction() as conn:
        await conn.execute(
            _UPSERT_SETTINGS_SQL,
            {"name": "PlacementOS Instance", "settings": json.dumps(settings)},
        )
    invalidate_email_policy_cache()


async def has_any_memberships() -> bool:
    async with service_connection() as conn:
        result = await conn.execute(_HAS_MEMBERSHIPS_SQL)
        return bool(result.scalar_one())


async def insert_bootstrap_membership(
    conn: AsyncConnection, user_id: UUID, role: str
) -> None:
    await conn.execute(
        _INSERT_MEMBERSHIP_SQL, {"user_id": user_id, "role": role}
    )
