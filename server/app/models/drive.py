from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

PolicyAction = Literal[
    "allow", "deny", "require_approval",
    "restrict_to_subset", "flag_for_review",
]


class PolicyIn(BaseModel):
    season: str = Field(min_length=4, max_length=16)
    rule_key: str = Field(min_length=2, max_length=64)
    trigger: Literal[
        "drive_publish", "student_apply_attempt",
        "result_declaration", "offer_acceptance",
    ] = "student_apply_attempt"
    scope: dict[str, Any] = Field(default_factory=dict)
    condition: dict[str, Any]
    action: PolicyAction
    on_fail_action: PolicyAction | None = None
    reason_code: str | None = Field(default=None, max_length=64)


class PolicyOut(BaseModel):
    id: UUID
    season: str
    rule_key: str
    version: int
    trigger: str
    scope: dict[str, Any]
    condition: dict[str, Any]
    action: str
    on_fail_action: str | None
    reason_code: str | None
    is_active: bool


class PolicyUpdate(BaseModel):
    action: PolicyAction | None = None
    on_fail_action: PolicyAction | None = None
    reason_code: str | None = None
    scope: dict[str, Any] | None = None
    condition: dict[str, Any] | None = None
    is_active: bool | None = None


class JobProfileIn(BaseModel):
    tier_code: str
    title: str = Field(min_length=1, max_length=128)
    ctc_amount: float | None = Field(default=None, ge=0)
    company_criteria: dict[str, Any] = Field(default_factory=dict)
    max_applications_allowed: int | None = Field(default=None, ge=1)


class DriveCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    company_id: UUID
    season: str | None = None


class JobProfileOut(BaseModel):
    id: UUID
    drive_id: UUID
    tier_code: str
    title: str
    ctc_amount: float | None
    company_criteria: dict[str, Any]
    eligibility_policy_version: str | None


class DriveOut(BaseModel):
    id: UUID
    company_id: UUID
    company_name: str | None
    season: str
    title: str
    status: str
    published_at: datetime | None
    job_profiles: list[JobProfileOut] = Field(default_factory=list)
