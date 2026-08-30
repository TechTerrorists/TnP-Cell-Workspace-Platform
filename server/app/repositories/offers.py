from uuid import UUID

from sqlalchemy import text

from app.core.db import service_connection
from app.core.exceptions import ApiError


_LIST_DRIVES_FOR_RECRUITER = text(
    """
    select d.id, d.title, d.status, d.season, d.created_at,
           c.name as company_name,
           count(a.id) as applicant_count,
           count(a.id) filter (where a.status = 'shortlisted') as shortlisted_count,
           count(a.id) filter (where a.status = 'offered') as offered_count
    from public.drives d
    join public.companies c on c.id = d.company_id
    left join public.job_profiles jp on jp.drive_id = d.id
    left join public.applications a on a.job_profile_id = jp.id
    where d.company_id = :company_id
    group by d.id, c.name
    order by d.created_at desc
    """
)


async def list_drives_for_recruiter(company_id: UUID) -> list[dict]:
    async with service_connection() as conn:
        rows = (
            await conn.execute(_LIST_DRIVES_FOR_RECRUITER, {"company_id": company_id})
        ).mappings().all()
        return [dict(r) for r in rows]


_LIST_APPLICANTS = text(
    """
    select a.id as application_id, a.status, a.applied_at,
           a.eligibility_evaluation,
           s.id as student_id, s.full_name, s.email, s.roll_number,
           s.cgpa, s.active_backlog_count, s.attendance_percent,
           s.department_id, d.code as department_code,
           jp.id as job_profile_id,            jp.title as job_profile_title,
           jp.ctc_amount, jp.tier_id,
           t.code as tier_code, t.label as tier_label
    from public.applications a
    join public.job_profiles jp on jp.id = a.job_profile_id
    join public.drives dr on dr.id = jp.drive_id
    join public.students s on s.id = a.student_id
    join public.departments d on d.id = s.department_id
    join public.tiers t on t.id = jp.tier_id
    where dr.id = :drive_id and dr.company_id = :company_id
    order by a.applied_at desc
    """
)


async def list_applicants_for_drive(company_id: UUID, drive_id: UUID) -> list[dict]:
    async with service_connection() as conn:
        row = (
            await conn.execute(
                text("select 1 from public.drives where id = :id and company_id = :cid"),
                {"id": drive_id, "cid": company_id},
            )
        ).first()
        if row is None:
            raise ApiError("Drive not found", code="DRIVE_NOT_FOUND", status_code=404)

        rows = (
            await conn.execute(_LIST_APPLICANTS, {"drive_id": drive_id, "company_id": company_id})
        ).mappings().all()
        return [dict(r) for r in rows]


async def update_application_status(
    company_id: UUID, application_id: UUID, new_status: str
) -> dict:
    allowed = {"shortlisted", "rejected"}
    if new_status not in allowed:
        raise ApiError("Invalid status", code="INVALID_STATUS", status_code=400)

    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    """
                    select a.id, a.status
                    from public.applications a
                    join public.job_profiles jp on jp.id = a.job_profile_id
                    join public.drives d on d.id = jp.drive_id
                    where a.id = :app_id and d.company_id = :company_id
                    """
                ),
                {"app_id": application_id, "company_id": company_id},
            )
        ).mappings().first()
        if row is None:
            raise ApiError("Application not found", code="APPLICATION_NOT_FOUND", status_code=404)
        if row["status"] == "offered":
            raise ApiError("Cannot change status of an offered application", code="INVALID_STATUS_TRANSITION", status_code=409)

        await conn.execute(
            text("update public.applications set status = :status where id = :id"),
            {"status": new_status, "id": application_id},
        )
        await conn.commit()
        return {"application_id": str(application_id), "status": new_status}


async def extend_offer(
    company_id: UUID,
    application_id: UUID,
    tier_id: UUID,
    ctc_amount: float,
    offer_type: str = "regular",
) -> dict:
    async with service_connection() as conn:
        app_row = (
            await conn.execute(
                text(
                    """
                    select a.id, a.student_id, a.job_profile_id, a.status,
                           jp.drive_id, d.company_id as drive_company_id
                    from public.applications a
                    join public.job_profiles jp on jp.id = a.job_profile_id
                    join public.drives d on d.id = jp.drive_id
                    where a.id = :app_id
                    """
                ),
                {"app_id": application_id},
            )
        ).mappings().first()
        if app_row is None:
            raise ApiError("Application not found", code="APPLICATION_NOT_FOUND", status_code=404)
        if app_row["drive_company_id"] != company_id:
            raise ApiError("Application not found", code="APPLICATION_NOT_FOUND", status_code=404)
        if app_row["status"] == "offered":
            raise ApiError("Offer already extended", code="DUPLICATE_OFFER", status_code=409)

        existing = (
            await conn.execute(
                text(
                    "select 1 from public.offers where application_id = :app_id and status in ('extended', 'accepted')"
                ),
                {"app_id": application_id},
            )
        ).first()
        if existing is not None:
            raise ApiError("Offer already extended", code="DUPLICATE_OFFER", status_code=409)

        result = await conn.execute(
            text(
                """
                insert into public.offers
                    (application_id, student_id, tier_id, ctc_amount, offer_type, status)
                values
                    (:application_id, :student_id, :tier_id, :ctc_amount, :offer_type, 'extended')
                returning id
                """
            ),
            {
                "application_id": application_id,
                "student_id": app_row["student_id"],
                "tier_id": tier_id,
                "ctc_amount": ctc_amount,
                "offer_type": offer_type,
            },
        )
        offer_id = result.scalar_one()

        await conn.execute(
            text("update public.applications set status = 'offered' where id = :id"),
            {"id": application_id},
        )
        await conn.commit()

        return {
            "offer_id": str(offer_id),
            "application_id": str(application_id),
            "student_id": str(app_row["student_id"]),
            "status": "extended",
        }


_LIST_OFFERS_FOR_RECRUITER = text(
    """
    select o.id, o.application_id, o.ctc_amount, o.offer_type, o.status,
           o.created_at, o.decided_at,
           s.full_name as student_name, s.roll_number, s.cgpa,
           d.code as department_code,
           jp.title as job_profile_title,
           t.code as tier_code, t.label as tier_label
    from public.offers o
    join public.students s on s.id = o.student_id
    join public.departments d on d.id = s.department_id
    join public.applications a on a.id = o.application_id
    join public.job_profiles jp on jp.id = a.job_profile_id
    join public.drives dr on dr.id = jp.drive_id
    join public.tiers t on t.id = o.tier_id
    where dr.company_id = :company_id
    order by o.created_at desc
    """
)


async def list_offers_for_recruiter(company_id: UUID) -> list[dict]:
    async with service_connection() as conn:
        rows = (
            await conn.execute(_LIST_OFFERS_FOR_RECRUITER, {"company_id": company_id})
        ).mappings().all()
        return [dict(r) for r in rows]


async def get_drive_summary(company_id: UUID, drive_id: UUID) -> dict:
    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    """
                    select d.id, d.title, d.status, d.season, c.name as company_name
                    from public.drives d
                    join public.companies c on c.id = d.company_id
                    where d.id = :drive_id and d.company_id = :company_id
                    """
                ),
                {"drive_id": drive_id, "company_id": company_id},
            )
        ).mappings().first()
        if row is None:
            raise ApiError("Drive not found", code="DRIVE_NOT_FOUND", status_code=404)
        return dict(row)


async def list_offers_for_student(student_id: UUID) -> list[dict]:
    async with service_connection() as conn:
        rows = (
            await conn.execute(
                text(
                    """
                    select o.id, o.ctc_amount, o.offer_type, o.status,
                           o.created_at, o.decided_at,
                           c.name as company_name,
                           jp.title as job_profile_title,
                           t.code as tier_code, t.label as tier_label,
                           a.job_profile_id
                    from public.offers o
                    join public.applications a on a.id = o.application_id
                    join public.job_profiles jp on jp.id = a.job_profile_id
                    join public.drives dr on dr.id = jp.drive_id
                    join public.companies c on c.id = dr.company_id
                    join public.tiers t on t.id = o.tier_id
                    where o.student_id = :student_id
                    order by o.created_at desc
                    """
                ),
                {"student_id": student_id},
            )
        ).mappings().all()
        return [dict(r) for r in rows]


async def respond_to_offer(student_id: UUID, offer_id: UUID, decision: str) -> dict:
    if decision not in ("accepted", "declined"):
        raise ApiError("Invalid decision", code="INVALID_DECISION", status_code=400)

    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    "select id, student_id, status from public.offers where id = :id"
                ),
                {"id": offer_id},
            )
        ).mappings().first()
        if row is None:
            raise ApiError("Offer not found", code="OFFER_NOT_FOUND", status_code=404)
        if str(row["student_id"]) != str(student_id):
            raise ApiError("Offer not found", code="OFFER_NOT_FOUND", status_code=404)
        if row["status"] not in ("extended",):
            raise ApiError(
                "Offer has already been decided",
                code="OFFER_ALREADY_DECIDED",
                status_code=409,
            )

        await conn.execute(
            text(
                "update public.offers set status = :status, decided_at = now() where id = :id"
            ),
            {"status": decision, "id": offer_id},
        )
        await conn.commit()
        return {"offer_id": str(offer_id), "status": decision}
