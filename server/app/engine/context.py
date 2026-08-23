"""EvalContext and result dataclasses — the engine's entire data surface.

Zero I/O by design (evalFunc.md §4): every field is pre-fetched by the
repositories layer and frozen into plain dataclasses before evaluation.
`now` is injected, never read from a system clock — this is what makes
deterministic replay testing possible.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID


@dataclass(frozen=True)
class StudentSnapshot:
    student_id: UUID
    department_id: UUID | None
    department_code: str | None   # e.g. 'CSE' — drives branch-whitelist checks
    program_id: UUID | None
    batch_id: UUID | None
    graduation_year: int | None
    gender: str | None
    reservation_category: str | None
    cgpa: Decimal | None          # null → predicates fail with DATA_INCOMPLETE_CGPA
    active_backlog_count: int | None  # null → treated as 0 (safe default)
    attendance_percent: Decimal | None  # null → fail with DATA_INCOMPLETE_ATTENDANCE


@dataclass(frozen=True)
class OfferSnapshot:
    offer_id: UUID
    tier_id: UUID
    tier_code: str
    tier_rank: int                # higher = better tier
    ctc_amount: Decimal | None
    status: str                   # 'extended' | 'accepted' | ...
    is_accepted: bool


@dataclass(frozen=True)
class DebarmentSnapshot:
    debarment_id: UUID
    scope: str                    # 'global' | 'tier' | 'drive'
    scope_ref_id: UUID | None     # tier_id or drive_id when scoped
    starts_at: datetime | None
    expires_at: datetime | None   # None = permanent


@dataclass(frozen=True)
class ApplicationSnapshot:
    application_id: UUID
    job_profile_id: UUID
    tier_code: str
    season: str
    status: str                   # 'applied' | 'rejected' | ...
    applied_at: datetime
    rejected_at: datetime | None  # drives days_since_last_rejection cooldowns


@dataclass(frozen=True)
class JobProfileSnapshot:
    job_profile_id: UUID
    drive_id: UUID
    tier_id: UUID
    tier_code: str
    tier_rank: int
    ctc_amount: Decimal | None
    season: str


# --- policy snapshot shapes (what compile_snapshot freezes at publish) ---

PolicyAction = Literal[
    "allow", "deny", "require_approval",
    "restrict_to_subset", "flag_for_review",
]
PolicySource = Literal["tpc_policy", "company_criteria"]


@dataclass(frozen=True)
class SnapshotPolicy:
    rule_id: str                  # stable rule_key, e.g. 'unlock_dream_via_1_5x'
    condition: dict               # AND/OR/NOT predicate tree
    action: PolicyAction          # taken when condition evaluates True
    on_fail_action: PolicyAction | None = None  # taken when False; None = abstain
    reason_code: str | None = None              # shown on fail/deny outcomes
    source: PolicySource = "tpc_policy"


@dataclass(frozen=True)
class EligibilityPolicySnapshot:
    """The frozen, scope-resolved policy set for one job profile."""

    policies: list[SnapshotPolicy]


@dataclass(frozen=True)
class EvalContext:
    student: StudentSnapshot
    offers: list[OfferSnapshot]             # all offers; accepted flagged
    debarments: list[DebarmentSnapshot]     # rows; expiry checked against now
    applications: list[ApplicationSnapshot]  # current season's applications
    job_profile: JobProfileSnapshot
    now: datetime                 # INJECTED — never datetime.now() in here
    tier_ranks: dict[str, int] = field(default_factory=dict)  # code -> rank
    # Scratch list mutated during evaluation (per-evaluation only): reason
    # codes raised as DataIncompleteError by predicates, surfaced in the
    # final EligibilityResult. Never reused across evaluations.
    data_gap_codes: list[str] = field(default_factory=list)


# --- outcome / result shapes ---

EvaluationErrorReason = Literal["unknown_predicate", "malformed_condition"]


@dataclass(frozen=True)
class EvaluationError:
    """A single policy that could not be evaluated and therefore abstained.

    Services layer writes these to audit_events as policy_evaluation_error;
    resolution proceeds with one fewer opinion (fail-closed backstop).
    """

    rule_id: str
    error: EvaluationErrorReason
    detail: str


@dataclass(frozen=True)
class PolicyOutcome:
    rule_id: str
    action: PolicyAction
    reason_code: str | None
    source: PolicySource


@dataclass(frozen=True)
class EligibilityReason:
    rule_id: str
    reason_code: str
    human_readable: str
    source: PolicySource


ResultKind = Literal["eligible", "ineligible", "eligible_pending_approval"]


@dataclass(frozen=True)
class EligibilityResult:
    result: ResultKind
    reasons: list[EligibilityReason]
    evaluated_against_policy_version: str
    evaluated_at: datetime
    restrictions: list[EligibilityReason] = field(default_factory=list)
    flag_for_review: bool = False
    errors: list[EvaluationError] = field(default_factory=list)
