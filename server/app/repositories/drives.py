import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection

from app.core.db import service_connection
from app.core.exceptions import ApiError

_DRIVE_WITH_PROFILES_SQL = text(
    """
    select d.id, d.company_id, c.name as company_name, d.season, d.title,
           d.status, d.published_at
    from public.drives d
    left join public.companies c on c.id = d.company_id
    where d.id = :drive_id
    """
)

_JOB_PROFILES_SQL = text(
    """
    select jp.id, jp.drive_id, t.code as tier_code, jp.title,
           jp.ctc_amount, jp.company_criteria, jp.eligibility_policy_version
    from public.job_profiles jp
    join public.tiers t on t.id = jp.tier_id
    where jp.drive_id = :drive_id
    order by jp.created_at
    """
)

_INSERT_JOB_PROFILE_SQL = text(
    """
    insert into public.job_profiles
        (drive_id, tier_id, title, ctc_amount, company_criteria,
         max_applications_allowed)
    values
        (:drive_id, :tier_id, :title, :ctc_amount,
         cast(:company_criteria as jsonb), :max_applications_allowed)
    returning id
    """
)


async def create_drive(
    conn: AsyncConnection, *, company_id: UUID, season: str, title: str, created_by: UUID
) -> UUID:
    result = await conn.execute(
        text(
            """
            insert into public.drives (company_id, season, title, status, created_by)
            values (:company_id, :season, :title, 'draft', :created_by)
            returning id
            """
        ),
        {
            "company_id": company_id,
            "season": season,
            "title": title,
            "created_by": created_by,
        },
    )
    return result.scalar_one()


async def get_drive(drive_id: UUID) -> dict | None:
    async with service_connection() as conn:
        row = (
            await conn.execute(_DRIVE_WITH_PROFILES_SQL, {"drive_id": drive_id})
        ).mappings().first()
        if row is None:
            return None
        drive = dict(row)
        profiles = (
            await conn.execute(_JOB_PROFILES_SQL, {"drive_id": drive_id})
        ).mappings().all()
        drive["job_profiles"] = [dict(p) for p in profiles]
        return drive


async def add_job_profile(
    conn: AsyncConnection,
    *,
    drive_id: UUID,
    tier_code: str,
    title: str,
    ctc_amount: float | None,
    company_criteria: dict,
    max_applications_allowed: int | None,
) -> UUID:
    tier_row = (
        await conn.execute(
            text("select id from public.tiers where code = :code"),
            {"code": tier_code},
        )
    ).first()
    if tier_row is None:
        raise ApiError(f"Unknown tier {tier_code!r}", code="TIER_NOT_FOUND", status_code=422)
    result = await conn.execute(
        _INSERT_JOB_PROFILE_SQL,
        {
            "drive_id": drive_id,
            "tier_id": tier_row[0],
            "title": title,
            "ctc_amount": ctc_amount,
            "company_criteria": json.dumps(company_criteria),
            "max_applications_allowed": max_applications_allowed,
        },
    )
    return result.scalar_one()


async def set_drive_status(conn: AsyncConnection, drive_id: UUID, status: str) -> None:
    await conn.execute(
        text(
            """
            update public.drives
            set status = :status,
                published_at = case when :status = 'published' then now() else published_at end
            where id = :drive_id
            """
        ),
        {"status": status, "drive_id": drive_id},
    )


async def freeze_job_profile_snapshot(
    conn: AsyncConnection,
    *,
    job_profile_id: UUID,
    snapshot_json: str,
    version: str,
) -> None:
    await conn.execute(
        text(
            """
            update public.job_profiles
            set eligibility_policy_snapshot = cast(:snapshot as jsonb),
                eligibility_policy_version = :version
            where id = :job_profile_id
            """
        ),
        {"snapshot": snapshot_json, "version": version, "job_profile_id": job_profile_id},
    )


async def job_profile_for_publish(job_profile_id: UUID) -> dict | None:
    """Job profile + drive context needed by compile_snapshot (service pool)."""
    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    """
                    select jp.id, jp.drive_id, jp.company_criteria,
                           jp.title, t.code as tier_code, t.rank as tier_rank,
                           d.season
                    from public.job_profiles jp
                    join public.tiers t on t.id = jp.tier_id
                    join public.drives d on d.id = jp.drive_id
                    where jp.id = :id
                    """
                ),
                {"id": job_profile_id},
            )
        ).mappings().first()
        return dict(row) if row else None


async def list_published_job_profiles_for_student(student_id: UUID) -> list[dict]:
    """Published, snapshot-frozen job profiles for the student's season —
    self-contained (season resolved via subselect) so it can run in
    parallel with the student-side context fetch."""
    async with service_connection() as conn:
        rows = (
            await conn.execute(
                text(
                    """
                    select jp.id, jp.drive_id, jp.title, jp.ctc_amount,
                           t.id as tier_id, t.code as tier_code, t.rank as tier_rank,
                           t.label as tier_label, d.season,
                           c.name as company_name, d.title as drive_title,
                           jp.eligibility_policy_snapshot,
                           jp.eligibility_policy_version
                    from public.job_profiles jp
                    join public.tiers t on t.id = jp.tier_id
                    join public.drives d on d.id = jp.drive_id
                    left join public.companies c on c.id = d.company_id
                    where d.status = 'published'
                      and jp.eligibility_policy_snapshot is not null
                      and d.season = (
                        select b.season from public.students s
                        join public.batches b on b.id = s.batch_id
                        where s.id = :student_id
                      )
                    order by jp.created_at desc
                    """
                ),
                {"student_id": student_id},
            )
        ).mappings().all()
        return [dict(r) for r in rows]


async def list_published_job_profiles(season: str) -> list[dict]:
    async with service_connection() as conn:
        rows = (
            await conn.execute(
                text(
                    """
                    select jp.id, jp.drive_id, jp.title, jp.ctc_amount,
                           t.id as tier_id, t.code as tier_code, t.rank as tier_rank,
                           t.label as tier_label, d.season,
                           c.name as company_name, d.title as drive_title,
                           jp.eligibility_policy_snapshot,
                           jp.eligibility_policy_version
                    from public.job_profiles jp
                    join public.tiers t on t.id = jp.tier_id
                    join public.drives d on d.id = jp.drive_id
                    left join public.companies c on c.id = d.company_id
                    where d.status = 'published'
                      and d.season = :season
                      and jp.eligibility_policy_snapshot is not null
                    order by jp.created_at desc
                    """
                ),
                {"season": season},
            )
        ).mappings().all()
        return [dict(r) for r in rows]
