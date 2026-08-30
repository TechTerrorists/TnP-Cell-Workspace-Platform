from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import text

from app.core.db import service_connection
from app.core.exceptions import ApiError
from app.repositories.drives import list_published_job_profiles_for_student
from app.engine.context import (
    ApplicationSnapshot,
    DebarmentSnapshot,
    EvalContext,
    JobProfileSnapshot,
    OfferSnapshot,
    StudentSnapshot,
)

_STUDENT_SQL = text(
    """
    select s.id, s.department_id, d.code as department_code,
           b.program_id, b.id as batch_id, b.graduation_year,
           s.gender, s.reservation_category,
           s.cgpa, s.active_backlog_count, s.attendance_percent
    from public.students s
    join public.departments d on d.id = s.department_id
    join public.batches b on b.id = s.batch_id
    where s.id = :student_id
    """
)

_OFFERS_SQL = text(
    """
    select o.id, o.tier_id, t.code as tier_code, t.rank as tier_rank,
           o.ctc_amount, o.status
    from public.offers o
    join public.tiers t on t.id = o.tier_id
    where o.student_id = :student_id and o.status = 'accepted'
    """
)

_DEBARMENTS_SQL = text(
    """
    select id, scope, scope_ref_id, starts_at, expires_at
    from public.debarments
    where student_id = :student_id
      and (expires_at is null or expires_at > now())
    """
)

_GET_STUDENT_PROFILE = text(
    """
    select s.id, s.user_id, s.roll_number, s.full_name, s.email, s.phone,
           s.gender, s.reservation_category, s.cgpa, s.active_backlog_count,
           s.attendance_percent, s.department_id, s.batch_id,
           d.code as department_code, d.name as department_name,
           b.label as batch_label, b.graduation_year, b.season
    from public.students s
    join public.departments d on d.id = s.department_id
    join public.batches b on b.id = s.batch_id
    where s.user_id = :user_id
    """
)

_APPLICATIONS_SQL = text(
    """
    select a.id, a.job_profile_id, t.code as tier_code,
           d.season, a.status, a.applied_at
    from public.applications a
    join public.job_profiles jp on jp.id = a.job_profile_id
    join public.tiers t on t.id = jp.tier_id
    join public.drives d on d.id = jp.drive_id
    where a.student_id = :student_id
      and a.status in ('applied', 'shortlisted', 'rejected')
    """
)

_TIERS_SQL = text("select code, rank from public.tiers")

_JOB_PROFILE_SQL = text(
    """
    select jp.id, jp.drive_id, jp.ctc_amount,
           t.id as tier_id, t.code as tier_code, t.rank as tier_rank,
           d.season
    from public.job_profiles jp
    join public.tiers t on t.id = jp.tier_id
    join public.drives d on d.id = jp.drive_id
    where jp.id = :job_profile_id
    """
)


def _dec(value) -> Decimal | None:
    return Decimal(str(value)) if value is not None else None


async def load_student_side(student_id: UUID, *, season: str | None = None) -> dict:
    """Profile-independent half of EvalContext: student snapshot, offers,
    debarments, applications, tier ranks — fetched ONCE regardless of how
    many job profiles we evaluate against."""
    async with service_connection() as conn:
        srow = (
            await conn.execute(_STUDENT_SQL, {"student_id": student_id})
        ).mappings().first()
        if srow is None:
            raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)

        offer_rows = (
            await conn.execute(_OFFERS_SQL, {"student_id": student_id})
        ).mappings().all()
        deb_rows = (
            await conn.execute(_DEBARMENTS_SQL, {"student_id": student_id})
        ).mappings().all()
        app_rows = (
            await conn.execute(_APPLICATIONS_SQL, {"student_id": student_id})
        ).mappings().all()
        tier_rows = (await conn.execute(_TIERS_SQL)).mappings().all()

    return {
        "season": season,
        "srow": srow,
        "offers": [
            OfferSnapshot(
                offer_id=r["id"],
                tier_id=r["tier_id"],
                tier_code=r["tier_code"],
                tier_rank=r["tier_rank"],
                ctc_amount=_dec(r["ctc_amount"]),
                status=r["status"],
                is_accepted=True,
            )
            for r in offer_rows
        ],
        "debarments": [
            DebarmentSnapshot(
                debarment_id=r["id"],
                scope=r["scope"],
                scope_ref_id=r["scope_ref_id"],
                starts_at=r["starts_at"],
                expires_at=r["expires_at"],
            )
            for r in deb_rows
        ],
        "applications": [
            ApplicationSnapshot(
                application_id=r["id"],
                job_profile_id=r["job_profile_id"],
                tier_code=r["tier_code"],
                season=r["season"],
                status=r["status"],
                applied_at=r["applied_at"],
                rejected_at=None,
            )
            for r in app_rows
        ],
        "tier_ranks": {r["code"]: r["rank"] for r in tier_rows},
    }


async def load_dashboard_data(student_id: UUID) -> tuple[dict, list[dict]]:
    """Everything the eligibility dashboard needs, queried concurrently.

    Over high-latency links the wall time is the slowest single query,
    not the sum of six of them.
    """
    student_side_task = load_student_side(student_id)
    profiles_task = list_published_job_profiles_for_student(student_id)
    student_side, profiles = await asyncio.gather(
        student_side_task, profiles_task
    )
    return student_side, profiles


def build_eval_context(student_side: dict, jrow) -> EvalContext:
    """Assemble the final EvalContext from cached student-side data plus a
    single job-profile row (as returned by load_job_profile_row)."""
    srow = student_side["srow"]
    student = StudentSnapshot(
        student_id=srow["id"],
        department_id=srow["department_id"],
        department_code=srow["department_code"],
        program_id=srow["program_id"],
        batch_id=srow["batch_id"],
        graduation_year=srow["graduation_year"],
        gender=srow["gender"],
        reservation_category=srow["reservation_category"],
        cgpa=_dec(srow["cgpa"]),
        active_backlog_count=srow["active_backlog_count"],
        attendance_percent=_dec(srow["attendance_percent"]),
    )
    job_profile = JobProfileSnapshot(
        job_profile_id=jrow["id"],
        drive_id=jrow["drive_id"],
        tier_id=jrow["tier_id"],
        tier_code=jrow["tier_code"],
        tier_rank=jrow["tier_rank"],
        ctc_amount=_dec(jrow["ctc_amount"]),
        season=jrow["season"],
    )
    return EvalContext(
        student=student,
        offers=student_side["offers"],
        debarments=student_side["debarments"],
        applications=student_side["applications"],
        job_profile=job_profile,
        now=datetime.now(timezone.utc),
        tier_ranks=dict(student_side["tier_ranks"]),
    )


async def load_job_profile_row(job_profile_id: UUID):
    async with service_connection() as conn:
        jrow = (
            await conn.execute(_JOB_PROFILE_SQL, {"job_profile_id": job_profile_id})
        ).mappings().first()
    if jrow is None:
        raise ApiError("Job profile not found", code="JOB_PROFILE_NOT_FOUND", status_code=404)
    return jrow


async def load_job_profile_rows(season: str) -> list[dict]:
    """All published, snapshot-frozen job profiles for a season — one query."""
    async with service_connection() as conn:
        rows = (
            await conn.execute(
                text(
                    """
                    select jp.id, jp.drive_id, jp.ctc_amount,
                           t.id as tier_id, t.code as tier_code, t.rank as tier_rank,
                           d.season
                    from public.job_profiles jp
                    join public.tiers t on t.id = jp.tier_id
                    join public.drives d on d.id = jp.drive_id
                    where d.status = 'published'
                      and d.season = :season
                      and jp.eligibility_policy_snapshot is not null
                    """
                ),
                {"season": season},
            )
        ).mappings().all()
        return [dict(r) for r in rows]


async def load_eval_context(student_id: UUID, job_profile_id: UUID) -> EvalContext:
    """Single-student, single-profile context (apply-time gate path)."""
    student_side = await load_student_side(student_id)
    jrow = await load_job_profile_row(job_profile_id)
    return build_eval_context(student_side, jrow)


async def get_student_season(student_id: UUID) -> str | None:
    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    "select b.season from public.students s "
                    "join public.batches b on b.id = s.batch_id "
                    "where s.id = :id"
                ),
                {"id": student_id},
            )
        ).first()
        return row[0] if row else None


async def get_student_user_id(student_id: UUID) -> UUID:
    async with service_connection() as conn:
        user_id = (
            await conn.execute(
                text("select user_id from public.students where id = :id"),
                {"id": student_id},
            )
        ).scalar()
    if user_id is None:
        raise ApiError(
            "Student has no linked login account",
            code="STUDENT_NOT_FOUND",
            status_code=404,
        )
    return user_id


async def get_student_profile_by_user_id(user_id: UUID) -> dict:
    async with service_connection() as conn:
        row = (
            await conn.execute(_GET_STUDENT_PROFILE, {"user_id": str(user_id)})
        ).mappings().first()
    if row is None:
        raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)
    return dict(row)


async def update_student_profile(user_id: UUID, profile_data: dict) -> dict:
    async with service_connection() as conn:
        row = (
            await conn.execute(_GET_STUDENT_PROFILE, {"user_id": str(user_id)})
        ).mappings().first()
    if row is None:
        raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)

    student_id = row["id"]
    allowed_fields = {"full_name", "phone", "gender", "reservation_category"}
    updates = {k: v for k, v in profile_data.items() if k in allowed_fields}
    if not updates:
        return dict(row)

    set_clauses = ", ".join(f"{k} = :{k}" for k in updates)
    updates["student_id"] = student_id

    async with service_connection() as conn:
        await conn.execute(
            text(
                f"update public.students set {set_clauses}, updated_at = now() "
                "where id = :student_id"
            ),
            updates,
        )
        await conn.commit()

    return await get_student_profile_by_user_id(user_id)


_STUDENT_PROFILE_BY_ID = text(
    """
    select s.id, s.user_id, s.roll_number, s.full_name, s.email, s.phone,
           s.gender, s.reservation_category, s.cgpa, s.active_backlog_count,
           s.attendance_percent, s.department_id, s.batch_id,
           d.code as department_code, d.name as department_name,
           b.label as batch_label, b.graduation_year, b.season
    from public.students s
    join public.departments d on d.id = s.department_id
    join public.batches b on b.id = s.batch_id
    where s.id = :student_id
    """
)


async def get_student_profile_by_student_id(student_id: UUID) -> dict:
    async with service_connection() as conn:
        row = (
            await conn.execute(_STUDENT_PROFILE_BY_ID, {"student_id": student_id})
        ).mappings().first()
    if row is None:
        raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)
    return dict(row)
