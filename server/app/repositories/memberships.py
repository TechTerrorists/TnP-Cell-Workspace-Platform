from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection

_FETCH_MEMBERSHIPS_SQL = text(
    """
    select
        m.role,
        m.department_id,
        s.id  as student_id,
        cr.company_id
    from public.memberships m
    left join public.students s
        on s.user_id = m.user_id
    left join public.company_recruiters cr
        on cr.user_id = m.user_id
    where m.user_id = :user_id
    """
)


async def load_membership_context(
    conn: AsyncConnection, user_id: UUID
) -> dict:
    result = await conn.execute(_FETCH_MEMBERSHIPS_SQL, {"user_id": user_id})
    rows = result.mappings().all()

    roles: set[str] = set()
    department_ids: set[UUID] = set()
    student_id: UUID | None = None
    company_id: UUID | None = None

    for row in rows:
        roles.add(row["role"])
        if row["department_id"] is not None:
            department_ids.add(row["department_id"])
        if row["student_id"] is not None:
            student_id = row["student_id"]
        if row["company_id"] is not None:
            company_id = row["company_id"]

    return {
        "roles": roles,
        "department_ids": department_ids,
        "student_id": student_id,
        "company_id": company_id,
    }
