"""Golden fixtures — one test per predicate plus null/edge behaviors (§14)."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.engine.errors import DataIncompleteError, MalformedConditionError
from app.engine.predicates import PREDICATE_REGISTRY
from tests.engine.conftest import (
    NOW,
    accepted_offer,
    application,
    context,
    debarment,
    job_profile,
    student,
)


class TestAcademicPredicates:
    def test_cgpa_pass_and_fail(self):
        ctx = context(student_snapshot=student(cgpa="8.20"))
        assert PREDICATE_REGISTRY["cgpa"]({"predicate": "cgpa", "op_cmp": ">=", "value": 8.0}, ctx)
        assert not PREDICATE_REGISTRY["cgpa"]({"predicate": "cgpa", "op_cmp": ">=", "value": 8.5}, ctx)

    def test_cgpa_null_fails_closed_with_reason(self):
        ctx = context(student_snapshot=student(cgpa=None))
        with pytest.raises(DataIncompleteError) as exc:
            PREDICATE_REGISTRY["cgpa"]({"predicate": "cgpa", "value": 6.0}, ctx)
        assert exc.value.reason_code == "DATA_INCOMPLETE_CGPA"

    def test_backlog_null_defaults_to_zero(self):
        ctx = context(student_snapshot=student(backlogs=None))
        node = {"predicate": "active_backlog_count", "op_cmp": "<=", "value": 2}
        assert PREDICATE_REGISTRY["active_backlog_count"](node, ctx)

    def test_backlog_exceeded(self):
        ctx = context(student_snapshot=student(backlogs=3))
        node = {"predicate": "active_backlog_count", "op_cmp": "<=", "value": 2}
        assert not PREDICATE_REGISTRY["active_backlog_count"](node, ctx)

    def test_attendance_pass(self):
        ctx = context(student_snapshot=student(attendance="75.00"))
        node = {"predicate": "attendance_percent", "op_cmp": ">=", "value": 75}
        assert PREDICATE_REGISTRY["attendance_percent"](node, ctx)

    def test_attendance_null_fails_with_reason(self):
        ctx = context()
        with pytest.raises(DataIncompleteError) as exc:
            PREDICATE_REGISTRY["attendance_percent"](
                {"predicate": "attendance_percent", "value": 75}, ctx
            )
        assert exc.value.reason_code == "DATA_INCOMPLETE_ATTENDANCE"


class TestDebarmentPredicate:
    def test_global_active_debarment_blocks(self):
        ctx = context(debarments=[debarment(scope="global")])
        assert PREDICATE_REGISTRY["has_active_debarment"]({"predicate": "has_active_debarment"}, ctx)

    def test_expired_debarment_ignored(self):
        expired = debarment(expires_at=NOW - timedelta(days=1))
        ctx = context(debarments=[expired])
        assert not PREG("has_active_debarment", ctx)

    def test_tier_scope_matches_only_this_profile(self):
        jp = job_profile(tier_code="dream")
        matching = debarment(scope="tier", scope_ref_id=jp.tier_id)
        other = debarment(scope="tier", scope_ref_id=__import__("uuid").uuid4())
        assert PREG("has_active_debarment", context(jp=jp, debarments=[matching]))
        assert not PREG("has_active_debarment", context(jp=jp, debarments=[other]))

    def test_future_start_not_active_yet(self):
        future = debarment(starts_at=datetime(2027, 1, 1, tzinfo=timezone.utc))
        assert not PREG("has_active_debarment", context(debarments=[future]))


def PREG(name, ctx, **node):
    return PREDICATE_REGISTRY[name]({"predicate": name, **node}, ctx)


class TestOfferTierPredicates:
    def test_has_no_offer_true_when_clean(self):
        assert PREG("has_no_offer", context())

    def test_has_no_offer_false_when_accepted(self):
        ctx = context(offers=[accepted_offer()])
        assert not PREG("has_no_offer", ctx)

    def test_current_offer_tier_match_by_code(self):
        ctx = context(offers=[accepted_offer(tier_code="mass")])
        assert PREG("current_offer_tier", ctx, op_cmp="==", value="mass")
        assert not PREG("current_offer_tier", ctx, op_cmp="==", value="dream")

    def test_best_offer_used_not_any(self):
        # accepted mass + accepted dream -> best is dream
        ctx = context(offers=[accepted_offer(tier_code="mass"), accepted_offer(tier_code="dream")])
        assert PREG("current_offer_tier", ctx, op_cmp="==", value="dream")

    def test_current_offer_tier_without_offer_raises_data_incomplete(self):
        with pytest.raises(DataIncompleteError):
            PREG("current_offer_tier", context(), op_cmp="==", value="mass")


class TestCtcMultiplier:
    def test_unlock_passes_at_15x(self):
        # mass offer at 6L; new dream CTC 12L >= 1.5 * 6 = 9
        ctx = context(offers=[accepted_offer(ctc="6.00")], jp=job_profile(ctc="12.00"))
        assert PREG("new_ctc_multiplier", ctx, op_cmp=">=", value=1.5)

    def test_unlock_fails_below_threshold(self):
        ctx = context(offers=[accepted_offer(ctc="9.00")], jp=job_profile(ctc="12.00"))
        assert not PREG("new_ctc_multiplier", ctx, op_cmp=">=", value=1.5)

    def test_skipped_when_no_base_offer(self):
        ctx = context(jp=job_profile(ctc="12.00"))
        assert not PREG("new_ctc_multiplier", ctx, op_cmp=">=", value=1.5)


class TestApplicationHistory:
    def test_applied_count_in_tier_counts_season_apps(self):
        apps = [application(tier_code="mass"), application(tier_code="mass")]
        ctx = context(applications=apps, jp=job_profile(tier_code="dream"))
        assert not PREG("applied_count_in_tier", ctx, op_cmp="<=", value=1, tier="mass")
        assert PREG("applied_count_in_tier", ctx, op_cmp="<=", value=2, tier="mass")

    def test_cooldown_passes_trivially_with_no_rejections(self):
        assert PREG("days_since_last_rejection", context(), value=30)

    def test_cooldown_blocks_recent_rejection(self):
        recent = NOW - timedelta(days=5)
        apps = [application(status="rejected", rejected_at=recent)]
        assert not PREG("days_since_last_rejection", context(applications=apps), value=30)

    def test_cooldown_passes_after_window(self):
        old = NOW - timedelta(days=45)
        apps = [application(status="rejected", rejected_at=old)]
        assert PREG("days_since_last_rejection", context(applications=apps), value=30)


class TestMembershipPredicates:
    def test_reservation_category_match(self):
        ctx = context(student_snapshot=student(category="OBC"))
        assert PREG("reservation_category_in", ctx, categories=["SC", "OBC"])
        assert not PREG("reservation_category_in", ctx, categories=["SC"])

    def test_reservation_null_fails_unless_include_null(self):
        ctx = context(student_snapshot=student(category=None))
        with pytest.raises(DataIncompleteError):
            PREG("reservation_category_in", ctx, categories=["SC"])
        assert PREG("reservation_category_in", ctx, categories=["SC"], include_null=True)

    def test_department_whitelist(self):
        ctx = context(student_snapshot=student(department_code="CSE"))
        assert PREG("department_code_in", ctx, codes=["CSE", "IT"])
        assert not PREG("department_code_in", ctx, codes=["ECE"])

    def test_department_null_fails_closed(self):
        ctx = context(student_snapshot=student(department_code=None))
        with pytest.raises(DataIncompleteError):
            PREG("department_code_in", ctx, codes=["CSE"])


class TestTimeWindow:
    def test_within_window_bounds_inclusive(self):
        node = {
            "start": "2026-08-22T09:14:00+00:00",
            "end": "2026-08-25T00:00:00+00:00",
        }
        assert PREG("within_window", context(), start=node["start"], end=node["end"])

    def test_after_window_fails(self):
        assert not PREG(
            "within_window",
            context(),
            start="2026-01-01T00:00:00+00:00",
            end="2026-08-01T00:00:00+00:00",
        )


class TestMalformedNodes:
    def test_missing_value_is_malformed(self):
        with pytest.raises(MalformedConditionError):
            PREG("cgpa", context())

    def test_unknown_op_cmp(self):
        with pytest.raises((MalformedConditionError, TypeError)):
            PREG("cgpa", context(), value=8, op_cmp="~")
