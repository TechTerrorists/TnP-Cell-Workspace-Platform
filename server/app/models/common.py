from enum import StrEnum

from pydantic import BaseModel


class MembershipRole(StrEnum):
    PLATFORM_ADMIN = "platform_admin"
    TPC_SUPER_ADMIN = "tpc_super_admin"
    DEPT_COORDINATOR = "dept_coordinator"
    APPROVER = "approver"
    AUDITOR = "auditor"
    STUDENT = "student"
    COMPANY_RECRUITER = "company_recruiter"


ADMIN_ROLES = (
    MembershipRole.PLATFORM_ADMIN,
    MembershipRole.TPC_SUPER_ADMIN,
)

READER_ADMIN_ROLES = ADMIN_ROLES + (
    MembershipRole.DEPT_COORDINATOR,
    MembershipRole.APPROVER,
    MembershipRole.AUDITOR,
)


class ErrorBody(BaseModel):
    code: str
    message: str
    details: object | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody
