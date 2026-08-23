"""Interpreter + resolution semantics: precedence, fail-closed, side channels,
composite ladder trees, purity/determinism property (evalFunc.md §5, §7, §14).
"""

from copy import deepcopy
from datetime import datetime, timedelta, timezone

from app.engine.evaluator import evaluate_single, eval_condition
from app.engine.context import EvalContext
from app.engine.errors import UnknownPredicateError
from tests.engine.conftest import (
    NOW,
    TIER_RANKS,
    accepted_offer,
    application,
    context,
    job_profile,
    policy,
    snapshot,
    student,
)


class TestEvalCondition:
    def test_and_all_true(self):
        node = {
            "op": "AND",
            "children": [
                {"predicate": "has_no_offer"},
                {"predicate": "cgpa", "op_cmp": ">=", "value": 7.0},
            ],
        }
        assert eval_condition(node, context())

    def test_or_short_circuit(self):
        node = {
            "op": "OR",
            "children": [
                {"predicate": "has_no_offer"},
                {"op": "AND", "children": [{"predicate": "cgpa", "value": 99}]},
            ],
        }
        # has_no_offer True -> OR passes without evaluating the cgpa branch
        ctx = context(student_snapshot=student(cgpa="3.00"))
        assert eval_condition(node, ctx)

    def test_not_negates(self):
        node = {"op": "NOT", "children": [{"predicate": "has_no_offer"}]}
        ctx = context(offers=[accepted_offer()])
        assert eval_condition(node, ctx)

    def test_unknown_predicate_raises(self):
        with __import__("pytest").raises(UnknownPredicateError):
            eval_condition({"predicate": "no_such_thing"}, context())


# The canonical unlock_dream_via_1_5x tree from PRD §5.4
UNLOCK_DREAM = {
    "op": "OR",
    "children": [
        {"op": "AND", "children": [{"predicate": "has_no_offer"}]},
        {
            "op": "AND",
            "children": [
                {"predicate": "current_offer_tier", "op_cmp": "==", "value": "mass"},
                {"predicate": "new_ctc_multiplier", "op_cmp": ">=", "value": 1.5},
            ],
        },
    ],
}

NO_DOWNGRADE = {
    "op": "NOT",
    "children": [
        {
            "op": "AND",
            "children": [
                {"predicate": "current_offer_tier", "op_cmp": ">=", "value": "super_dream"},
                {"predicate": "current_offer_tier", "op_cmp": "<=", "value": "dream"},
            ],
        }
    ],
}


class TestCompositeLadder:
    def test_unlock_no_offer_eligible(self):
        snap = snapshot(
            policy("unlock_dream_via_1_5x", UNLOCK_DREAM, "allow", "deny", "DREAM_LOCKED_BELOW_1_5X")
        )
        result = evaluate_single(snap, context(jp=job_profile(tier_code="dream")), "v1")
        assert result.result == "eligible"
        assert result.reasons == []  # clean eligible explains nothing

    def test_unlock_via_15x_multiplier(self):
        snap = snapshot(
            policy("unlock_dream_via_1_5x", UNLOCK_DREAM, "allow", "deny", "DREAM_LOCKED_BELOW_1_5X")
        )
        ctx = context(
            offers=[accepted_offer(tier_code="mass", ctc="6.00")],
            jp=job_profile(tier_code="dream", ctc="12.00"),
        )
        assert evaluate_single(snap, ctx, "v1").result == "eligible"

    def test_unlock_denied_below_15x_with_reason(self):
        snap = snapshot(
            policy("unlock_dream_via_1_5x", UNLOCK_DREAM, "allow", "deny", "DREAM_LOCKED_BELOW_1_5X")
        )
        ctx = context(
            offers=[accepted_offer(tier_code="mass", ctc="9.00")],
            jp=job_profile(tier_code="dream", ctc="12.00"),
        )
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "ineligible"
        assert result.reasons[0].reason_code == "DREAM_LOCKED_BELOW_1_5X"

    def test_baseline_plus_tier_lock_combo(self):
        baseline = policy(
            "baseline",
            {"op": "AND", "children": [{"predicate": "cgpa", "op_cmp": ">=", "value": 7.5}]},
            "allow",
        )
        # Downgrade block: deny when the student's best accepted tier ranks
        # strictly above the tier being applied to.
        lock = policy(
            "no_downgrade",
            {"predicate": "current_offer_tier", "op_cmp": ">", "value": "mass"},
            "deny",
            reason_code="TIER_DOWNGRADE_BLOCKED",
        )
        snap = snapshot(baseline, lock)
        ctx = context(
            student_snapshot=student(cgpa="8.20"),
            offers=[accepted_offer(tier_code="super_dream", ctc="30.00")],
            jp=job_profile(tier_code="mass"),
        )
        result = evaluate_single(snap, ctx, "v2")
        assert result.result == "ineligible"
        assert any(r.reason_code == "TIER_DOWNGRADE_BLOCKED" for r in result.reasons)

    def test_same_tier_not_blocked_by_downgrade_rule(self):
        baseline = policy(
            "baseline",
            {"predicate": "cgpa", "op_cmp": ">=", "value": 7.5},
            "allow",
        )
        lock = policy(
            "no_downgrade",
            {"predicate": "current_offer_tier", "op_cmp": ">", "value": "dream"},
            "deny",
        )
        snap = snapshot(baseline, lock)
        ctx = context(
            student_snapshot=student(cgpa="8.20"),
            offers=[accepted_offer(tier_code="dream", ctc="12.00")],
            jp=job_profile(tier_code="dream", ctc="24.00"),
        )
        assert evaluate_single(snap, ctx, "v2").result == "eligible"


class TestPrecedence:
    def test_deny_beats_allow(self):
        snap = snapshot(
            policy("baseline", {"predicate": "has_no_offer"}, "allow"),
            policy("blacklist", {"predicate": "has_active_debarment"}, "deny", reason_code="DEBARRED"),
        )
        ctx = context(debarments=[__import__("tests.engine.conftest", fromlist=["debarment"]).debarment()])
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "ineligible"
        assert result.reasons[0].reason_code == "DEBARRED"
        assert result.reasons[0].rule_id == "blacklist"

    def test_require_approval_beats_allow(self):
        snap = snapshot(
            policy("baseline", {"predicate": "cgpa", "op_cmp": ">=", "value": 7.0}, "allow"),
            policy("review", {"predicate": "cgpa", "op_cmp": "<", "value": 8.0}, "require_approval", reason_code="CGPA_REVIEW"),
        )
        ctx = context(student_snapshot=student(cgpa="7.50"))
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "eligible_pending_approval"

    def test_fail_closed_when_zero_policies_fire(self):
        snap = snapshot()  # empty snapshot: no opinions at all
        result = evaluate_single(snap, context(), "v1")
        assert result.result == "ineligible"
        codes = [r.reason_code for r in result.reasons]
        assert "NO_MATCHING_ELIGIBILITY_POLICY" in codes

    def test_abstaining_policy_contributes_nothing(self):
        # on_fail_action=None means the policy abstains on failure
        snap = snapshot(policy("strict", {"predicate": "cgpa", "value": 9.9}, "allow"))
        ctx = context(student_snapshot=student(cgpa="6.00"))
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "ineligible"  # fail-closed, not eligible


class TestSideChannels:
    def test_restrict_to_subset_attaches_but_does_not_block(self):
        snap = snapshot(
            policy("baseline", {"predicate": "has_no_offer"}, "allow"),
            policy(
                "day_gate",
                {"predicate": "within_window", "start": "2026-01-01T00:00:00+00:00", "end": "2027-01-01T00:00:00+00:00"},
                "restrict_to_subset",
                reason_code="DAY2_GATED",
            ),
        )
        result = evaluate_single(snap, context(), "v1")
        assert result.result == "eligible"
        assert len(result.restrictions) == 1
        assert result.restrictions[0].reason_code == "DAY2_GATED"

    def test_flag_for_review_recorded(self):
        snap = snapshot(
            policy("baseline", {"predicate": "has_no_offer"}, "allow"),
            policy("watch", {"predicate": "attendance_percent", "value": 60}, None, "flag_for_review", "LOW_ATTENDANCE"),
        )
        ctx = context(student_snapshot=student(attendance="55.00"))
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "eligible"
        assert result.flag_for_review is True


class TestUnknownPredicateDegradation:
    def test_unknown_predicate_policy_abstains_never_500s(self):
        snap = snapshot(
            policy("legacy_rule", {"predicate": "deprecated_check_v0"}, "allow"),
            policy("baseline", {"predicate": "has_no_offer"}, "allow"),
        )
        result = evaluate_single(snap, context(), "v1")
        assert result.result == "eligible"  # one fewer opinion, still resolvable
        assert len(result.errors) == 1
        assert result.errors[0].rule_id == "legacy_rule"
        assert result.errors[0].error == "unknown_predicate"


class TestDataGaps:
    def test_cgpa_null_surfaces_data_incomplete_reason(self):
        snap = snapshot(
            policy("baseline", {"predicate": "cgpa", "op_cmp": ">=", "value": 7.5}, "allow")
        )
        ctx = context(student_snapshot=student(cgpa=None))
        result = evaluate_single(snap, ctx, "v1")
        assert result.result == "ineligible"
        codes = [r.reason_code for r in result.reasons]
        assert "DATA_INCOMPLETE_CGPA" in codes
        assert "NO_MATCHING_ELIGIBILITY_POLICY" in codes


class TestPurityProperty:
    def test_same_inputs_identical_output(self):
        """Property test: evaluate is a pure function of (snapshot, ctx)."""
        snap = snapshot(
            policy("baseline", {"predicate": "cgpa", "op_cmp": ">=", "value": 7.5}, "allow"),
            policy("unlock", UNLOCK_DREAM, "allow", "deny", "DREAM_LOCKED_BELOW_1_5X"),
            policy("debar", {"predicate": "has_active_debarment"}, "deny", reason_code="DEBARRED"),
        )
        ctx = context(
            offers=[accepted_offer(ctc="6.00")],
            applications=[application(status="applied")],
            jp=job_profile(ctc="12.00"),
        )

        frozen_snap = deepcopy(snap.__dict__)
        frozen_ctx = (deepcopy(ctx.student), list(ctx.offers), list(ctx.debarments),
                      list(ctx.applications), deepcopy(ctx.job_profile), ctx.now,
                      dict(ctx.tier_ranks), list(ctx.data_gap_codes))

        first = evaluate_single(snap, ctx, "v1")
        second = evaluate_single(snap, ctx, "v1")

        rebuilt_ctx = EvalContext(*frozen_ctx)
        third = evaluate_single(
            type(snap)(**frozen_snap), rebuilt_ctx, "v1"
        )

        assert first.result == second.result == third.result
        assert first.reasons == second.reasons == third.reasons
        assert first.evaluated_at == second.evaluated_at == third.evaluated_at

    def test_injected_now_drives_window_replay(self):
        """Replay guarantee: same tree, different injected now -> correct
        historical evaluation without touching a system clock."""
        window_policy = policy(
            "windowed",
            {"predicate": "within_window", "start": "2026-08-01T00:00:00+00:00", "end": "2026-09-01T00:00:00+00:00"},
            "allow",
        )
        snap = snapshot(window_policy)
        inside = context(now=datetime(2026, 8, 15, tzinfo=timezone.utc))
        outside = context(now=datetime(2026, 10, 15, tzinfo=timezone.utc))
        assert evaluate_single(snap, inside, "v1").result == "eligible"
        assert evaluate_single(snap, outside, "v1").result == "ineligible"
