from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import text

from app.core.db import service_connection
from app.core.exceptions import ApiError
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
      and (starts_at is null or starts_at <= now())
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


async def load_eval_context(student_id: UUID, job_profile_id: UUID) -> EvalContext:
    """Single bulk context fetch per evalFunc.md §9 — O(1) round trips."""
    async with service_connection() as conn:
        srow = (
            await conn.execute(_STUDENT_SQL, {"student_id": student_id})
        ).mappings().first()
        if srow is None:
            raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)

        jrow = (
            await conn.execute(_JOB_PROFILE_SQL, {"job_profile_id": job_profile_id})
        ).mappings().first()
        if jrow is None:
            raise ApiError("Job profile not found", code="JOB_PROFILE_NOT_FOUND", status_code=404)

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

    offers = [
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
    ]

    debarments = [
        DebarmentSnapshot(
            debarment_id=r["id"],
            scope=r["scope"],
            scope_ref_id=r["scope_ref_id"],
            starts_at=r["starts_at"],
            expires_at=r["expires_at"],
        )
        for r in deb_rows
    ]

    applications = [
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
    ]

    return EvalContext(
        student=student,
        offers=offers,
        debarments=debarments,
        applications=applications,
        job_profile=job_profile,
        now=datetime.now(timezone.utc),
        tier_ranks={r["code"]: r["rank"] for r in tier_rows},
    )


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
