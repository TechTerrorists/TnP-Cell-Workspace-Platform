"""Shared builders for engine tests — synthetic students, snapshots, contexts."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from app.engine.context import (
    ApplicationSnapshot,
    DebarmentSnapshot,
    EligibilityPolicySnapshot,
    EvalContext,
    JobProfileSnapshot,
    OfferSnapshot,
    SnapshotPolicy,
    StudentSnapshot,
)

NOW = datetime(2026, 8, 22, 9, 14, 0, tzinfo=timezone.utc)
TIER_RANKS = {"mass": 1, "dream": 2, "super_dream": 3}


def student(
    *,
    cgpa="8.20",
    backlogs=0,
    attendance=None,
    department_code="CSE",
    category=None,
) -> StudentSnapshot:
    return StudentSnapshot(
        student_id=uuid4(),
        department_id=uuid4(),
        department_code=department_code,
        program_id=uuid4(),
        batch_id=uuid4(),
        graduation_year=2027,
        gender=None,
        reservation_category=category,
        cgpa=Decimal(cgpa) if cgpa is not None else None,
        active_backlog_count=backlogs,
        attendance_percent=(
            Decimal(attendance) if attendance is not None else None
        ),
    )


def job_profile(
    *, tier_code="dream", ctc="12.00", season="2026-27"
) -> JobProfileSnapshot:
    return JobProfileSnapshot(
        job_profile_id=uuid4(),
        drive_id=uuid4(),
        tier_id=uuid4(),
        tier_code=tier_code,
        tier_rank=TIER_RANKS[tier_code],
        ctc_amount=Decimal(ctc) if ctc is not None else None,
        season=season,
    )


def accepted_offer(*, tier_code="mass", ctc="6.00") -> OfferSnapshot:
    return OfferSnapshot(
        offer_id=uuid4(),
        tier_id=uuid4(),
        tier_code=tier_code,
        tier_rank=TIER_RANKS[tier_code],
        ctc_amount=Decimal(ctc),
        status="accepted",
        is_accepted=True,
    )


def debarment(
    *, scope="global", scope_ref_id=None, expires_at=None, starts_at=None
) -> DebarmentSnapshot:
    return DebarmentSnapshot(
        debarment_id=uuid4(),
        scope=scope,
        scope_ref_id=scope_ref_id,
        starts_at=starts_at,
        expires_at=expires_at,  # None = permanent
    )


def application(
    *, tier_code="mass", status="applied", rejected_at=None, season="2026-27"
) -> ApplicationSnapshot:
    return ApplicationSnapshot(
        application_id=uuid4(),
        job_profile_id=uuid4(),
        tier_code=tier_code,
        season=season,
        status=status,
        applied_at=NOW,
        rejected_at=rejected_at,
    )


def policy(
    rule_id="rule",
    condition=None,
    action="allow",
    on_fail_action=None,
    reason_code=None,
    source="tpc_policy",
) -> SnapshotPolicy:
    return SnapshotPolicy(
        rule_id=rule_id,
        condition=condition if condition is not None else {"predicate": "has_no_offer"},
        action=action,
        on_fail_action=on_fail_action,
        reason_code=reason_code,
        source=source,
    )


def snapshot(*policies: SnapshotPolicy) -> EligibilityPolicySnapshot:
    return EligibilityPolicySnapshot(policies=list(policies))


def context(
    *,
    student_snapshot=None,
    offers=None,
    debarments=None,
    applications=None,
    jp=None,
    now=NOW,
) -> EvalContext:
    return EvalContext(
        student=student_snapshot or student(),
        offers=offers or [],
        debarments=debarments or [],
        applications=applications or [],
        job_profile=jp or job_profile(),
        now=now,
        tier_ranks=dict(TIER_RANKS),
    )
