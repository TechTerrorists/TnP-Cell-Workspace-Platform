import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection

_INSERT_SQL = text(
    """
    insert into public.applications
        (student_id, job_profile_id, status, eligibility_evaluation)
    values
        (:student_id, :job_profile_id, 'applied', cast(:evaluation as jsonb))
    returning id
    """
)


async def exists_for(conn: AsyncConnection, student_id: UUID, job_profile_id: UUID) -> bool:
    row = (
        await conn.execute(
            text(
                "select 1 from public.applications "
                "where student_id = :student_id and job_profile_id = :job_profile_id"
            ),
            {"student_id": student_id, "job_profile_id": job_profile_id},
        )
    ).first()
    return row is not None


async def create(
    conn: AsyncConnection,
    *,
    student_id: UUID,
    job_profile_id: UUID,
    evaluation: dict,
) -> UUID:
    result = await conn.execute(
        _INSERT_SQL,
        {
            "student_id": student_id,
            "job_profile_id": job_profile_id,
            "evaluation": json.dumps(evaluation),
        },
    )
    return result.scalar_one()


_LIST_FOR_STUDENT_SQL = text(
    """
    select a.id, a.job_profile_id, jp.title as job_profile_title,
           c.name as company_name, t.code as tier_code, a.status,
           a.eligibility_evaluation, a.applied_at
    from public.applications a
    join public.job_profiles jp on jp.id = a.job_profile_id
    join public.drives d on d.id = jp.drive_id
    left join public.companies c on c.id = d.company_id
    join public.tiers t on t.id = jp.tier_id
    where a.student_id = :student_id
    order by a.applied_at desc
    """
)


async def list_for_student(student_id: UUID) -> list[dict]:
    from app.core.db import service_connection

    async with service_connection() as conn:
        rows = (
            await conn.execute(_LIST_FOR_STUDENT_SQL, {"student_id": student_id})
        ).mappings().all()
        return [dict(r) for r in rows]
