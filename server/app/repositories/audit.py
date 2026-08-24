import json
from uuid import UUID

from sqlalchemy import text

from app.core.db import service_connection

_INSERT_SQL = text(
    """
    insert into public.audit_events (actor_id, event_type, entity_type, entity_id, payload)
    values (:actor_id, :event_type, :entity_type, :entity_id,
            cast(:payload as jsonb))
    """
)


async def record_audit_event(
    *,
    actor_id: UUID | None,
    event_type: str,
    entity_type: str,
    entity_id: UUID | None = None,
    payload: dict | None = None,
) -> None:
    async with service_connection() as conn:
        await conn.execute(
            _INSERT_SQL,
            {
                "actor_id": actor_id,
                "event_type": event_type,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "payload": json.dumps(payload or {}),
            },
        )
