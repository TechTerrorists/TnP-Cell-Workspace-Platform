from uuid import UUID

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.db import service_transaction
from app.core.deps import AdminPrincipal, Principal
from app.core.exceptions import ApiError
from app.models.drive import DriveCreate, JobProfileIn
from app.repositories import drives as drives_repo
from app.services import publish_flow

router = APIRouter(tags=["drives"])


def _serialize_drive(drive: dict) -> dict:
    return {
        "id": str(drive["id"]),
        "company_id": str(drive["company_id"]),
        "company_name": drive["company_name"],
        "season": drive["season"],
        "title": drive["title"],
        "status": drive["status"],
        "published_at": drive["published_at"].isoformat() if drive["published_at"] else None,
        "job_profiles": [
            {
                "id": str(p["id"]),
                "drive_id": str(p["drive_id"]),
                "tier_code": p["tier_code"],
                "title": p["title"],
                "ctc_amount": float(p["ctc_amount"]) if p["ctc_amount"] is not None else None,
                "company_criteria": p["company_criteria"],
                "eligibility_policy_version": p["eligibility_policy_version"],
            }
            for p in drive["job_profiles"]
        ],
    }


@router.get("/drives/{drive_id}")
async def get_drive(drive_id: UUID, _: Principal) -> dict:
    drive = await drives_repo.get_drive(drive_id)
    if drive is None:
        raise ApiError("Drive not found", code="DRIVE_NOT_FOUND", status_code=404)
    return _serialize_drive(drive)


@router.post("/drives", status_code=201)
async def create_drive(body: DriveCreate, principal: Principal) -> dict:
    from app.core.db import user_connection

    season = body.season or get_settings().default_season or "2026-27"
    async with user_connection(principal.user_id) as conn:
        drive_id = await drives_repo.create_drive(
            conn,
            company_id=body.company_id,
            season=season,
            title=body.title,
            created_by=principal.user_id,
        )
    return {"id": str(drive_id), "season": season, "status": "draft"}


@router.put("/drives/{drive_id}/job-profiles", status_code=201)
async def add_job_profile(drive_id: UUID, body: JobProfileIn, _: AdminPrincipal) -> dict:
    drive = await drives_repo.get_drive(drive_id)
    if drive is None:
        raise ApiError("Drive not found", code="DRIVE_NOT_FOUND", status_code=404)
    async with service_transaction() as conn:
        jp_id = await drives_repo.add_job_profile(
            conn,
            drive_id=drive_id,
            tier_code=body.tier_code,
            title=body.title,
            ctc_amount=body.ctc_amount,
            company_criteria=body.company_criteria,
            max_applications_allowed=body.max_applications_allowed,
        )
    return {"id": str(jp_id)}


@router.post("/drives/{drive_id}/publish")
async def publish_drive(drive_id: UUID, principal: Principal) -> dict:
    return await publish_flow.publish_drive(drive_id, principal.user_id)
