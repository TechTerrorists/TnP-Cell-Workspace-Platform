from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class EligibilityReasonOut(BaseModel):
    rule_id: str
    reason_code: str
    human_readable: str
    source: str


class EligibilityResultOut(BaseModel):
    result: str
    reasons: list[EligibilityReasonOut] = Field(default_factory=list)
    restrictions: list[EligibilityReasonOut] = Field(default_factory=list)
    flag_for_review: bool = False
    evaluated_against_policy_version: str
    evaluated_at: datetime


class EligibleJobProfileOut(BaseModel):
    job_profile_id: UUID
    drive_id: UUID
    drive_title: str
    company_name: str | None
    title: str
    tier_code: str
    tier_label: str
    ctc_amount: float | None
    eligibility: EligibilityResultOut


class ApplicationCreate(BaseModel):
    job_profile_id: UUID


class ApplicationOut(BaseModel):
    id: UUID
    job_profile_id: UUID
    job_profile_title: str
    company_name: str | None
    tier_code: str
    status: str
    eligibility_evaluation: dict[str, Any]
    applied_at: datetime
