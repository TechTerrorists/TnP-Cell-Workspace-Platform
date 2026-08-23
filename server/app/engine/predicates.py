"""PREDICATE_REGISTRY — the 11 atomic eligibility predicates.

Every predicate is a pure function ``(node: dict, ctx: EvalContext) -> bool``.
None touch the database; all data arrives pre-fetched in the context
(evalFunc.md §6).

Missing-data behavior is declared per-predicate in ``PREDICATE_METADATA``
and enforced by raising :class:`DataIncompleteError`, which eval_condition
catches and treats as a fail-closed False while surfacing the reason code.
"""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Callable

from app.engine.context import EvalContext
from app.engine.errors import DataIncompleteError, MalformedConditionError


def _require(node: dict, key: str) -> Any:
    if key not in node or node[key] is None:
        raise MalformedConditionError(f"missing required key {key!r}")
    return node[key]


def _compare(left: Any, op_cmp: str, right: Any) -> bool:
    if op_cmp == "==":
        return left == right
    if op_cmp == "!=":
        return left != right
    if op_cmp == ">=":
        return left >= right
    if op_cmp == "<=":
        return left <= right
    if op_cmp == ">":
        return left > right
    if op_cmp == "<":
        return left < right
    raise MalformedConditionError(f"unsupported op_cmp {op_cmp!r}")


# ---------------------------------------------------------------------------
# Academic predicates
# ---------------------------------------------------------------------------


def cgpa(node: dict, ctx: EvalContext) -> bool:
    """Compare student CGPA against node['value'] using node['op_cmp']."""
    value = _require(node, "value")
    op_cmp = node.get("op_cmp", ">=")
    if ctx.student.cgpa is None:
        raise DataIncompleteError("DATA_INCOMPLETE_CGPA")
    return _compare(ctx.student.cgpa, op_cmp, Decimal(str(value)))


def active_backlog_count(node: dict, ctx: EvalContext) -> bool:
    """Compare backlog count; null defaults to 0 (safe default per §6)."""
    value = _require(node, "value")
    op_cmp = node.get("op_cmp", "<=")
    count = ctx.student.active_backlog_count
    if count is None:
        count = 0
    return _compare(count, op_cmp, int(value))


def attendance_percent(node: dict, ctx: EvalContext) -> bool:
    """Compare attendance; null → fail with DATA_INCOMPLETE_ATTENDANCE."""
    value = _require(node, "value")
    op_cmp = node.get("op_cmp", ">=")
    if ctx.student.attendance_percent is None:
        raise DataIncompleteError("DATA_INCOMPLETE_ATTENDANCE")
    return _compare(ctx.student.attendance_percent, op_cmp, Decimal(str(value)))


# ---------------------------------------------------------------------------
# Debarment / blacklist predicates
# ---------------------------------------------------------------------------


def has_active_debarment(node: dict, ctx: EvalContext) -> bool:
    """True if any non-expired debarment applies to this job profile.

    Honors node['scope'] when present ('global' | 'tier' | 'drive'):
    tier-scope matches the job profile's tier_id, drive-scope matches its
    drive_id. No scope key = any active debarment counts.
    """
    scope_filter = node.get("scope")
    tier_ref = str(ctx.job_profile.tier_id)
    drive_ref = str(ctx.job_profile.drive_id)
    now = ctx.now

    for d in ctx.debarments:
        if d.starts_at is not None and d.starts_at > now:
            continue
        if d.expires_at is not None and d.expires_at <= now:
            continue
        if scope_filter is not None and d.scope != scope_filter:
            continue
        if d.scope == "global":
            return True
        ref = str(d.scope_ref_id) if d.scope_ref_id is not None else None
        if d.scope == "tier" and ref == tier_ref:
            return True
        if d.scope == "drive" and ref == drive_ref:
            return True
    return False


# ---------------------------------------------------------------------------
# Placement-history / tier predicates
# ---------------------------------------------------------------------------


def _best_accepted_offer(ctx: EvalContext):
    best = None
    for offer in ctx.offers:
        if not offer.is_accepted:
            continue
        if best is None or offer.tier_rank > best.tier_rank:
            best = offer
    return best


def has_no_offer(_node: dict, ctx: EvalContext) -> bool:
    """True if no accepted offer exists."""
    return _best_accepted_offer(ctx) is None


def current_offer_tier(node: dict, ctx: EvalContext) -> bool:
    """Compare the rank of the student's best accepted offer's tier.

    Authored trees reference tiers by code (e.g. 'mass'); codes resolve
    through ctx.tier_ranks. Values that are already ints are compared
    directly as ranks. No accepted offer → DataIncompleteError so the
    enclosing branch fails closed rather than passing by accident.
    """
    value = _require(node, "value")
    op_cmp = node.get("op_cmp", "==")
    best = _best_accepted_offer(ctx)
    if best is None:
        raise DataIncompleteError("NO_ACTIVE_OFFER_FOR_TIER_CHECK")

    target_rank: int
    if isinstance(value, str):
        if value not in ctx.tier_ranks:
            raise MalformedConditionError(
                f"unknown tier code {value!r} — not in tier_ranks map"
            )
        target_rank = ctx.tier_ranks[value]
    else:
        target_rank = int(value)

    return _compare(best.tier_rank, op_cmp, target_rank)


def new_ctc_multiplier(node: dict, ctx: EvalContext) -> bool:
    """job_profile.ctc_amount >= node['value'] * base_accepted_offer_ctc.

    Requires an existing accepted offer as the base; if none exists this
    predicate returns False (skipped) — authored trees pair it inside an
    AND with current_offer_tier under an OR whose other branch is
    has_no_offer, which is what actually passes (evalFunc.md §6).
    """
    multiplier = _require(node, "value")
    base = _best_accepted_offer(ctx)
    if base is None or base.ctc_amount is None:
        return False
    if ctx.job_profile.ctc_amount is None:
        raise DataIncompleteError("DATA_INCOMPLETE_JOB_PROFILE_CTC")
    threshold = Decimal(str(multiplier)) * base.ctc_amount
    op_cmp = node.get("op_cmp", ">=")
    return _compare(ctx.job_profile.ctc_amount, op_cmp, threshold)


def applied_count_in_tier(node: dict, ctx: EvalContext) -> bool:
    """Count of this season's applications in a given tier vs threshold.

    node['tier'] names the tier by code; omitted means the job profile's
    own tier. node['value'] is the threshold, compared with node['op_cmp']
    (default '>=').
    """
    value = _require(node, "value")
    op_cmp = node.get("op_cmp", ">=")
    tier_code = node.get("tier") or ctx.job_profile.tier_code

    count = sum(
        1 for a in ctx.applications if a.season == ctx.job_profile.season
        and a.tier_code == tier_code
    )
    return _compare(count, op_cmp, int(value))


def days_since_last_rejection(node: dict, ctx: EvalContext) -> bool:
    """Cooldown check: at least node['value'] days since last rejection.

    No prior rejection → passes trivially (cooldown doesn't apply).
    """
    value = _require(node, "value")
    rejections = [
        a.rejected_at
        for a in ctx.applications
        if a.status == "rejected" and a.rejected_at is not None
    ]
    if not rejections:
        return True
    last = max(rejections)
    elapsed_days = (ctx.now - last).total_seconds() / 86400
    return _compare(elapsed_days, node.get("op_cmp", ">="), float(value))


# ---------------------------------------------------------------------------
# Diversity / reservation predicates
# ---------------------------------------------------------------------------


def department_code_in(node: dict, ctx: EvalContext) -> bool:
    """Membership check against node['codes'] (department codes like 'CSE').

    Used by company branch whitelists. Null department code fails closed.
    """
    codes = _require(node, "codes")
    if not isinstance(codes, list):
        raise MalformedConditionError("'codes' must be a list")
    valid = {str(c) for c in codes}
    code = ctx.student.department_code
    if code is None:
        raise DataIncompleteError("DATA_INCOMPLETE_DEPARTMENT")
    return code in valid


def reservation_category_in(node: dict, ctx: EvalContext) -> bool:
    """Membership check against node['categories'] (list of category codes).

    Null category fails closed unless 'include_null' is explicitly true on
    the node (evalFunc.md §6).
    """
    categories = _require(node, "categories")
    if not isinstance(categories, list):
        raise MalformedConditionError("'categories' must be a list")
    valid = {str(c) for c in categories}
    category = ctx.student.reservation_category
    if category is None:
        if node.get("include_null") is True:
            return True
        raise DataIncompleteError("DATA_INCOMPLETE_RESERVATION_CATEGORY")
    return category in valid


# ---------------------------------------------------------------------------
# Time-window predicates
# ---------------------------------------------------------------------------


def within_window(node: dict, ctx: EvalContext) -> bool:
    """node['start'] <= ctx.now <= node['end'] (ISO-8601 strings)."""
    start_raw = _require(node, "start")
    end_raw = _require(node, "end")
    start = datetime.fromisoformat(str(start_raw))
    end = datetime.fromisoformat(str(end_raw))
    return start <= ctx.now <= end


# ---------------------------------------------------------------------------
# Registry + write-time validation metadata
# ---------------------------------------------------------------------------

PredicateFn = Callable[[dict, EvalContext], bool]

PREDICATE_REGISTRY: dict[str, PredicateFn] = {
    "cgpa": cgpa,
    "active_backlog_count": active_backlog_count,
    "attendance_percent": attendance_percent,
    "has_active_debarment": has_active_debarment,
    "has_no_offer": has_no_offer,
    "current_offer_tier": current_offer_tier,
    "new_ctc_multiplier": new_ctc_multiplier,
    "applied_count_in_tier": applied_count_in_tier,
    "days_since_last_rejection": days_since_last_rejection,
    "department_code_in": department_code_in,
    "reservation_category_in": reservation_category_in,
    "within_window": within_window,
}

# Declared metadata consumed by write-time policy validation (evalFunc.md
# §11): expected value shape and declared null-behavior reason codes.
PREDICATE_METADATA: dict[str, dict] = {
    name: {
        "cgpa": {
            "value_type": "number",
            "default_op_cmp": ">=",
            "null_reason_codes": ["DATA_INCOMPLETE_CGPA"],
        },
        "active_backlog_count": {
            "value_type": "integer",
            "default_op_cmp": "<=",
            "null_behavior": "defaults_to_zero",
        },
        "attendance_percent": {
            "value_type": "number",
            "default_op_cmp": ">=",
            "null_reason_codes": ["DATA_INCOMPLETE_ATTENDANCE"],
        },
        "has_active_debarment": {"value_type": None},
        "has_no_offer": {"value_type": None},
        "current_offer_tier": {
            "value_type": "tier_code_or_int",
            "default_op_cmp": "==",
            "null_reason_codes": ["NO_ACTIVE_OFFER_FOR_TIER_CHECK"],
        },
        "new_ctc_multiplier": {
            "value_type": "number",
            "default_op_cmp": ">=",
            "null_reason_codes": ["DATA_INCOMPLETE_JOB_PROFILE_CTC"],
        },
        "applied_count_in_tier": {
            "value_type": "integer",
            "default_op_cmp": ">=",
        },
        "days_since_last_rejection": {
            "value_type": "number",
            "default_op_cmp": ">=",
        },
        "department_code_in": {
            "value_type": "none_uses_codes",
            "null_reason_codes": ["DATA_INCOMPLETE_DEPARTMENT"],
        },
        "reservation_category_in": {
            "value_type": "none_uses_categories",
            "null_reason_codes": ["DATA_INCOMPLETE_RESERVATION_CATEGORY"],
        },
        "within_window": {"value_type": "none_uses_start_end"},
    }[name]
    for name in PREDICATE_REGISTRY
}
