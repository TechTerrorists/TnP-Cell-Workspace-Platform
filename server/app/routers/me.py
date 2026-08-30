from fastapi import APIRouter

from app.core.deps import CurrentStudent, Principal
from app.models.offer import OfferDecision
from app.repositories import applications as applications_repo
from app.repositories import offers as offers_repo
from app.repositories import students as students_repo
from app.services import apply_flow

router = APIRouter(tags=["student-me"])


@router.get("/me/dashboard")
async def my_dashboard(student_id: CurrentStudent, principal: Principal) -> dict:
    """Single bulk call: profile + eligibility + applications + offers."""
    profile, eligibility, applications = await apply_flow.student_dashboard(student_id)
    offers = await offers_repo.list_offers_for_student(student_id)
    return {
        "profile": profile,
        "eligibility": eligibility,
        "applications": applications,
        "offers": offers,
    }


@router.get("/me/profile")
async def my_profile(principal: Principal) -> dict:
    return await students_repo.get_student_profile_by_user_id(principal.user_id)


@router.patch("/me/profile")
async def update_my_profile(body: dict, principal: Principal) -> dict:
    return await students_repo.update_student_profile(principal.user_id, body)


@router.get("/me/offers")
async def my_offers(student_id: CurrentStudent) -> list[dict]:
    return await offers_repo.list_offers_for_student(student_id)


@router.patch("/me/offers/{offer_id}")
async def respond_to_offer(
    offer_id: str, body: OfferDecision, student_id: CurrentStudent
) -> dict:
    from uuid import UUID
    return await offers_repo.respond_to_offer(student_id, UUID(offer_id), body.decision)
