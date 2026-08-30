from uuid import UUID

from fastapi import APIRouter

from app.core.deps import CompanyScope
from app.models.offer import ApplicationStatusUpdate, OfferCreate
from app.repositories import offers as offers_repo

router = APIRouter(prefix="/recruiter", tags=["recruiter"])


@router.get("/dashboard")
async def recruiter_dashboard(company_id: CompanyScope) -> list[dict]:
    return await offers_repo.list_drives_for_recruiter(company_id)


@router.get("/drives/{drive_id}/applicants")
async def drive_applicants(
    drive_id: UUID, company_id: CompanyScope
) -> list[dict]:
    return await offers_repo.list_applicants_for_drive(company_id, drive_id)


@router.get("/drives/{drive_id}")
async def drive_detail(drive_id: UUID, company_id: CompanyScope) -> dict:
    return await offers_repo.get_drive_summary(company_id, drive_id)


@router.patch("/applications/{application_id}/status")
async def update_status(
    application_id: UUID,
    body: ApplicationStatusUpdate,
    company_id: CompanyScope,
) -> dict:
    return await offers_repo.update_application_status(
        company_id, application_id, body.status
    )


@router.post("/offers", status_code=201)
async def create_offer(
    body: OfferCreate, company_id: CompanyScope
) -> dict:
    return await offers_repo.extend_offer(
        company_id=company_id,
        application_id=body.application_id,
        tier_id=body.tier_id,
        ctc_amount=body.ctc_amount,
        offer_type=body.offer_type,
    )


@router.get("/offers")
async def list_offers(company_id: CompanyScope) -> list[dict]:
    return await offers_repo.list_offers_for_recruiter(company_id)
