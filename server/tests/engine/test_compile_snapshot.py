"""compile_snapshot: scope resolution + company-criteria compilation (§8)."""

from __future__ import annotations

from datetime import timedelta

import pytest

from app.engine.compile_snapshot import compile_company_criteria, compile_snapshot, resolve_policies
from tests.engine.conftest import NOW, debarment, context


def jp_row(**overrides):
    row = {"tier_code": "dream", "season": "2026-27"}
    row.update(overrides)
    return row


def live_policy(rule_key="baseline", scope=None, **kw):
    row = {
        "rule_key": rule_key,
        "condition": {"predicate": "has_no_offer"},
        "action": "allow",
        "on_fail_action": None,
        "reason_code": None,
        "scope": scope or {},
    }
    row.update(kw)
    return row


class TestScopeResolution:
    def test_tier_scope_filters(self):
        policies = [
            live_policy("dream_rule", scope={"tier": "dream"}),
            live_policy("mass_rule", scope={"tier": "mass"}),
            live_policy("global_rule"),
        ]
        resolved = resolve_policies(policies, jp_row(tier_code="dream"))
        ids = {p.rule_id for p in resolved}
        assert ids == {"dream_rule", "global_rule"}

    def test_season_scope_mismatch_excluded(self):
        resolved = resolve_policies(
            [live_policy(scope={"season": "2025-26"})], jp_row()
        )
        assert resolved == []

    def test_unknown_scope_key_fails_closed(self):
        resolved = resolve_policies(
            [live_policy(scope={"campus": "main"})], jp_row()
        )
        assert resolved == []


class TestCompanyCriteria:
    def test_compiles_to_deny_only(self):
        compiled = compile_company_criteria({"min_cgpa": 7.0, "branches": ["CSE"]})
        # Narrowing-only, enforced mechanically: pass-action None means a
        # company criterion can never produce an allow; it only vetoes.
        assert all(p.action is None for p in compiled)
        assert all(p.on_fail_action == "deny" for p in compiled)
        assert all(p.source == "company_criteria" for p in compiled)

    def test_unknown_criterion_rejected_at_publish(self):
        with pytest.raises(ValueError):
            compile_company_criteria({"gender_preference": ["male"]})

    def test_empty_branches_list_rejected(self):
        with pytest.raises(ValueError):
            compile_company_criteria({"branches": []})


class TestFullCompile:
    def test_snapshot_and_version(self):
        snap, version = compile_snapshot(
            [live_policy(), live_policy("lock", scope={"tier": "dream"})],
            jp_row(tier_code="dream"),
            {"min_cgpa": 6.5},
        )
        assert len(snap.policies) == 3  # 2 tpc + 1 company
        assert version == "v2-2026-27"
        sources = {p.source for p in snap.policies}
        assert sources == {"tpc_policy", "company_criteria"}

    def test_compiled_snapshot_end_to_end_blocks_low_cgpa(self):
        """The full publish -> evaluate loop: company veto actually blocks."""
        from decimal import Decimal

        from app.engine.evaluator import evaluate_single
        from tests.engine.conftest import student

        snap, version = compile_snapshot(
            [live_policy()],
            jp_row(),
            {"min_cgpa": 8.5},
        )

        low = evaluate_single(snap, context(), version)
        assert low.result == "ineligible"
        assert any(r.reason_code == "COMPANY_CRITERIA_CGPA_NOT_MET" for r in low.reasons)
        assert any(r.source == "company_criteria" for r in low.reasons)

        high = evaluate_single(
            snap, context(student_snapshot=student(cgpa="9.00")), version
        )
        assert high.result == "eligible"
