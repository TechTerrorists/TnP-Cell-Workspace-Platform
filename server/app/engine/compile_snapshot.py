"""Drive-publish snapshot compilation — evalFunc.md §8 + PRD §5.6.

Scope-resolution and company-criteria compilation are pure functions over
pre-fetched rows; the services/publish_flow layer does the actual DB reads
and the freeze write. evaluate() never runs scope resolution itself.

Narrowing-only constraint: compiled company-criteria entries always have
``action="deny"`` and ``on_fail_action=None`` — they can veto, never
independently grant eligibility.
"""

from __future__ import annotations

from datetime import datetime

from app.engine.context import EligibilityPolicySnapshot, SnapshotPolicy


def _scope_matches(policy_scope: dict, job_profile: dict) -> bool:
    """A policy is in scope when every scope key it declares matches.

    Supported keys mirror the schema comment on policies.scope:
      tier           -> tier code ('dream')
      department_id  -> student's department (matched by caller-provided
                        department_id when evaluating; at publish time we
                        keep dept-scoped policies in the snapshot and let
                        predicates/conditions decide via context data)
      season         -> drive season (always matches here; caller filters)
    Unrecognized keys never match (fail closed).
    """
    for key, expected in policy_scope.items():
        if key == "tier":
            if job_profile.get("tier_code") != expected:
                return False
        elif key == "season":
            if job_profile.get("season") != expected:
                return False
        elif key == "department_id":
            # Department-scoped policies stay in every snapshot; the
            # condition tree decides per-student using ctx data.
            continue
        else:
            return False
    return True


def resolve_policies(
    live_policies: list[dict],
    job_profile: dict,
) -> list[SnapshotPolicy]:
    """Filter season-active TPC policies down to those in scope for a
    job profile and shape them into SnapshotPolicy entries.

    `live_policies` rows must carry: rule_key, condition, action,
    on_fail_action, reason_code, scope. Caller pre-filters is_active and
    trigger == 'student_apply_attempt'.
    """
    resolved: list[SnapshotPolicy] = []
    for row in live_policies:
        if not _scope_matches(row.get("scope") or {}, job_profile):
            continue
        resolved.append(
            SnapshotPolicy(
                rule_id=str(row["rule_key"]),
                condition=row["condition"],
                action=row["action"],
                on_fail_action=row.get("on_fail_action"),
                reason_code=row.get("reason_code"),
                source="tpc_policy",
            )
        )
    return resolved


def _veto(rule_id: str, condition: dict, reason_code: str) -> SnapshotPolicy:
    """A company criterion: abstain while satisfied, deny when violated.

    This preserves the narrowing-only constraint mechanically — the
    policy can never produce an allow because its pass-action is None.
    """
    return SnapshotPolicy(
        rule_id=rule_id,
        condition=condition,
        action=None,
        on_fail_action="deny",
        reason_code=reason_code,
        source="company_criteria",
    )


def compile_company_criteria(company_criteria: dict) -> list[SnapshotPolicy]:
    """Compile recruiter-proposed criteria into synthetic deny-only policies.

    Supported criteria keys (each becomes its own veto policy so the
    student-facing reasons identify exactly which criterion blocked):
      min_cgpa          -> cgpa predicate
      branches          -> department whitelist via reservation-style
                           membership on department code (condition uses
                           'department_code_in' authored as predicate tree)
      max_active_backlogs -> active_backlog_count ceiling
    Unknown keys raise ValueError at publish time — better to fail the
    publish than silently ignore an unenforced restriction.
    """
    policies: list[SnapshotPolicy] = []

    if "min_cgpa" in company_criteria:
        policies.append(
            _veto(
                "company_min_cgpa",
                {"predicate": "cgpa", "op_cmp": ">=", "value": company_criteria["min_cgpa"]},
                "COMPANY_CRITERIA_CGPA_NOT_MET",
            )
        )

    if "branches" in company_criteria:
        branches = company_criteria["branches"]
        if not isinstance(branches, list) or not branches:
            raise ValueError("company_criteria.branches must be a non-empty list")
        policies.append(
            _veto(
                "company_branch_whitelist",
                {"predicate": "department_code_in", "codes": [str(b) for b in branches]},
                "COMPANY_CRITERIA_BRANCH_RESTRICTED",
            )
        )

    if "max_active_backlogs" in company_criteria:
        policies.append(
            _veto(
                "company_max_backlogs",
                {
                    "predicate": "active_backlog_count",
                    "op_cmp": "<=",
                    "value": company_criteria["max_active_backlogs"],
                },
                "COMPANY_CRITERIA_BACKLOGS_EXCEEDED",
            )
        )

    unknown = set(company_criteria) - {
        "min_cgpa", "branches", "max_active_backlogs",
    }
    if unknown:
        raise ValueError(f"Unsupported company criteria keys: {sorted(unknown)}")

    return policies


def compile_snapshot(
    live_policies: list[dict],
    job_profile: dict,
    company_criteria: dict | None = None,
) -> tuple[EligibilityPolicySnapshot, str]:
    """Full publish-time compilation -> (frozen snapshot, version tag).

    Returns the immutable snapshot to store in
    job_profiles.eligibility_policy_snapshot along with a version string
    of the form '{n}-{season}' derived from the count of contributing
    TPC policies — good enough for human-auditable replay references.
    """
    tpc_entries = resolve_policies(live_policies, job_profile)
    company_entries = compile_company_criteria(company_criteria or {})
    snapshot = EligibilityPolicySnapshot(policies=[*tpc_entries, *company_entries])
    version = f"v{len(tpc_entries)}-{job_profile.get('season', 'unknown')}"
    return snapshot, version
