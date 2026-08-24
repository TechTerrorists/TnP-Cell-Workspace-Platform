from uuid import UUID

from fastapi import APIRouter

from app.core.deps import CurrentStudent
from app.models.application import ApplicationCreate, ApplicationOut
from app.services import apply_flow
from app.repositories import applications as applications_repo

router = APIRouter(tags=["eligibility"])


@router.get("/me/eligibility")
async def my_eligibility(student_id: CurrentStudent) -> list[dict]:
    return await apply_flow.eligibility_dashboard(student_id)


@router.post("/applications", status_code=201)
async def apply_to_job(
    body: ApplicationCreate, student_id: CurrentStudent
) -> dict:
    return await apply_flow.apply(student_id, body.job_profile_id)


@router.get("/applications")
async def list_applications(student_id: CurrentStudent) -> list[ApplicationOut]:
    rows = await applications_repo.list_for_student(student_id)
    return [
        ApplicationOut(
            id=r["id"],
            job_profile_id=r["job_profile_id"],
            job_profile_title=r["job_profile_title"],
            company_name=r["company_name"],
            tier_code=r["tier_code"],
            status=r["status"],
            eligibility_evaluation=r["eligibility_evaluation"],
            applied_at=r["applied_at"],
        )
        for r in rows
    ]
