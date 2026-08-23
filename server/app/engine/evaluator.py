"""The interpreter: condition-tree walking and multi-policy resolution.

Pure functions only — no I/O, no FastAPI imports (evalFunc.md §5, §7).
Determinism guarantee: same (snapshot, context) -> identical result.
"""

from __future__ import annotations

from datetime import datetime, timezone

from app.engine.context import (
    EligibilityPolicySnapshot,
    EligibilityReason,
    EligibilityResult,
    EvalContext,
    EvaluationError,
    PolicyOutcome,
    SnapshotPolicy,
)
from app.engine.errors import (
    DataIncompleteError,
    MalformedConditionError,
    UnknownPredicateError,
)
from app.engine.predicates import PREDICATE_REGISTRY

_HUMAN_READABLE = {
    "DATA_INCOMPLETE_CGPA": "Your CGPA data is missing or incomplete.",
    "DATA_INCOMPLETE_ATTENDANCE": "Your attendance data is missing or incomplete.",
    "NO_ACTIVE_OFFER_FOR_TIER_CHECK": "No accepted offer found for tier comparison.",
    "DATA_INCOMPLETE_JOB_PROFILE_CTC": "This drive's CTC information is incomplete.",
    "DATA_INCOMPLETE_RESERVATION_CATEGORY": "Your reservation category is not on record.",
}


def _human(reason_code: str) -> str:
    return _HUMAN_READABLE.get(reason_code, reason_code.replace("_", " ").capitalize() + ".")


def eval_condition(node: dict, ctx: EvalContext) -> bool:
    """Walk an AND/OR/NOT predicate tree against a context.

    DataIncompleteError inside any branch is caught and treated as False
    (fail closed) while the reason code is collected onto the context's
    scratch list for surfacing in the final result.
    """
    op = node.get("op")

    if op == "AND":
        children = node.get("children")
        if not isinstance(children, list):
            raise MalformedConditionError("AND node requires 'children' list")
        return all(eval_condition(child, ctx) for child in children)

    if op == "OR":
        children = node.get("children")
        if not isinstance(children, list):
            raise MalformedConditionError("OR node requires 'children' list")
        return any(eval_condition(child, ctx) for child in children)

    if op == "NOT":
        children = node.get("children")
        if not isinstance(children, list) or len(children) != 1:
            raise MalformedConditionError("NOT node requires exactly one child")
        try:
            return not eval_condition(children[0], ctx)
        except DataIncompleteError:
            # Negating missing data must not become a pass — fail closed.
            return False

    predicate = node.get("predicate")
    handler = PREDICATE_REGISTRY.get(predicate)  # type: ignore[arg-type]
    if handler is None:
        raise UnknownPredicateError(str(predicate))
    return handler(node, ctx)


def _evaluate_policy(
    policy: SnapshotPolicy, ctx: EvalContext
) -> tuple[PolicyOutcome | None, EvaluationError | None]:
    """One policy in isolation -> outcome, or None when it abstains."""
    try:
        condition_true = eval_condition(policy.condition, ctx)
    except UnknownPredicateError as exc:
        return None, EvaluationError(
            rule_id=policy.rule_id, error="unknown_predicate", detail=str(exc)
        )
    except MalformedConditionError as exc:
        return None, EvaluationError(
            rule_id=policy.rule_id, error="malformed_condition", detail=str(exc)
        )
    except DataIncompleteError as exc:
        # Predicate-level missing data: treat as branch failure so the
        # policy's own on_fail_action applies, and surface the gap.
        condition_true = False
        ctx.data_gap_codes.append(exc.reason_code)

    resolved_action = policy.action if condition_true else policy.on_fail_action
    if resolved_action is None:  # explicit abstention
        return None, None
    return (
        PolicyOutcome(
            rule_id=policy.rule_id,
            action=resolved_action,
            reason_code=policy.reason_code,
            source=policy.source,
        ),
        None,
    )


def _to_reasons(outcomes: list[PolicyOutcome], fallback_codes: list[str]) -> list[EligibilityReason]:
    reasons = [
        EligibilityReason(
            rule_id=o.rule_id,
            reason_code=o.reason_code or o.action.upper(),
            human_readable=(
                _human(o.reason_code)
                if o.reason_code
                else f"Rule {o.rule_id!r} ({o.source}) resolved to {o.action}."
            ),
            source=o.source,
        )
        for o in outcomes
    ]
    seen = {r.reason_code for r in reasons}
    reasons.extend(
        EligibilityReason(
            rule_id="__data__",
            reason_code=code,
            human_readable=_human(code),
            source="tpc_policy",
        )
        for code in dict.fromkeys(fallback_codes)
        if code not in seen
    )
    return reasons


def evaluate_single(
    snapshot: EligibilityPolicySnapshot,
    ctx: EvalContext,
    policy_version: str = "",
) -> EligibilityResult:
    """Authoritative eligibility decision for one student vs one job profile.

    Precedence (most restrictive wins): deny > require_approval > allow.
    restrict_to_subset / flag_for_review are side channels — they never
    determine the top-level result. Fail-closed: zero allows and zero
    denies resolves to ineligible with NO_MATCHING_ELIGIBILITY_POLICY.
    """
    outcomes: list[PolicyOutcome] = []
    errors: list[EvaluationError] = []

    for policy in snapshot.policies:
        outcome, error = _evaluate_policy(policy, ctx)
        if error is not None:
            errors.append(error)
        if outcome is not None:
            outcomes.append(outcome)

    evaluated_at = ctx.now.astimezone(timezone.utc)

    blocking = [o for o in outcomes if o.action == "deny"]
    if blocking:
        return EligibilityResult(
            result="ineligible",
            reasons=_to_reasons(blocking, ctx.data_gap_codes),
            evaluated_against_policy_version=policy_version,
            evaluated_at=evaluated_at,
            flag_for_review=_has_flag(outcomes),
            errors=errors,
        )

    pending = [o for o in outcomes if o.action == "require_approval"]
    if pending:
        return EligibilityResult(
            result="eligible_pending_approval",
            reasons=_to_reasons(pending, ctx.data_gap_codes),
            evaluated_against_policy_version=policy_version,
            evaluated_at=evaluated_at,
            flag_for_review=_has_flag(outcomes),
            errors=errors,
        )

    allowed = [o for o in outcomes if o.action == "allow"]
    if allowed:
        restricted = [
            _side_channel_reason(o)
            for o in outcomes
            if o.action == "restrict_to_subset"
        ]
        flagged = _has_flag(outcomes)
        # A bare allow with no matched restriction explains itself;
        # don't wall-of-text students who are simply eligible.
        reasons: list[EligibilityReason] = (
            [] if (len(allowed) == 1 and not restricted and not flagged) else _to_reasons(allowed, [])
        )
        return EligibilityResult(
            result="eligible",
            reasons=reasons,
            evaluated_against_policy_version=policy_version,
            evaluated_at=evaluated_at,
            restrictions=[r for r in restricted if r is not None],
            flag_for_review=flagged,
            errors=errors,
        )

    return EligibilityResult(
        result="ineligible",
        reasons=_to_reasons(
            [],
            [*ctx.data_gap_codes, "NO_MATCHING_ELIGIBILITY_POLICY"],
        ),
        evaluated_against_policy_version=policy_version,
        evaluated_at=evaluated_at,
        errors=errors,
    )


def _has_flag(outcomes: list[PolicyOutcome]) -> bool:
    return any(o.action == "flag_for_review" for o in outcomes)


def _side_channel_reason(o: PolicyOutcome) -> EligibilityReason:
    return EligibilityReason(
        rule_id=o.rule_id,
        reason_code=o.reason_code or "RESTRICTED_SUBSET",
        human_readable=(
            _human(o.reason_code)
            if o.reason_code
            else f"Rule {o.rule_id!r} attached a restriction to this drive."
        ),
        source=o.source,
    )


def evaluate_batch(
    snapshot: EligibilityPolicySnapshot,
    contexts: list[tuple[str, EvalContext]],
    policy_version: str = "",
) -> dict[str, EligibilityResult]:
    """In-process batch evaluation over pre-fetched contexts (§9).

    The repositories layer performs the single bulk context fetch; this
    function is the O(n) pure loop. `contexts` pairs student keys with
    their EvalContext so results can be mapped back.
    """
    return {
        key: evaluate_single(snapshot, ctx, policy_version)
        for key, ctx in contexts
    }
