from fastapi import APIRouter

from app.core.deps import Principal

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/me")
async def whoami(principal: Principal) -> dict:
    return {
        "user_id": str(principal.user_id),
        "email": principal.email,
        "roles": sorted(principal.roles),
        "department_ids": sorted(str(d) for d in principal.department_ids),
        "student_id": str(principal.student_id) if principal.student_id else None,
        "company_id": str(principal.company_id) if principal.company_id else None,
    }
