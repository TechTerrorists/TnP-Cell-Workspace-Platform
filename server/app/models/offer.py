from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class OfferCreate(BaseModel):
    application_id: UUID
    tier_id: UUID
    ctc_amount: float
    offer_type: str = Field(default="regular", pattern="^(regular|ppo)$")


class OfferOut(BaseModel):
    id: UUID
    application_id: UUID
    student_id: UUID | None = None
    ctc_amount: float
    offer_type: str
    status: str
    created_at: datetime
    decided_at: datetime | None = None


class OfferStudentOut(BaseModel):
    id: UUID
    ctc_amount: float
    offer_type: str
    status: str
    company_name: str
    job_profile_title: str
    tier_code: str
    tier_label: str
    job_profile_id: UUID
    created_at: datetime
    decided_at: datetime | None = None


class OfferDecision(BaseModel):
    decision: str = Field(pattern="^(accepted|declined)$")


class ApplicationStatusUpdate(BaseModel):
    status: str = Field(pattern="^(shortlisted|rejected)$")
