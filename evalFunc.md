# PlacementOS — PRD: The `evaluate()` Eligibility Engine

### Companion to: PlacementOS_SaaS_PRD.md, placementos_schema_single_tenant.sql

**Scope of this document:** the single server-side function that decides "can student S apply to job profile J" — its contract, algorithm, resolution semantics, and failure behavior. This is the interpreter half of the config-over-code bet; `policies.condition` (JSONB) is the program it walks.

---

## 1. Purpose & Non-Goals

**Purpose:** given a student and a job profile, return a deterministic, explainable, replayable eligibility decision.

**In scope:**

- Single-student evaluation (apply-time gate, dashboard rendering)
- Batch evaluation (drive-publish precompute, admin "preview eligible pool")
- Multi-policy conflict resolution
- Layering TPC-authored policy with company-proposed criteria
- Failure and data-quality handling

**Explicitly out of scope for this document:**

- The Policy Builder UI that authors `policies.condition`
- NIRF computation
- Notification dispatch (evaluate() emits outcomes; something else decides what to notify)

---

## 2. Where `evaluate()` Sits — Two Modes

This is worth stating precisely because it resolves an ambiguity from the schema design: **`evaluate()` never reads the live `policies` table for a student-facing decision.** It reads `job_profiles.eligibility_policy_snapshot` — the resolved, frozen policy set captured at drive-publish time (PRD §5.6 in the main doc). There are two distinct modes, and they must not be conflated:

| Mode                 | Reads from                                 | Used by                                                                   | Binding?                                                                                                       |
| -------------------- | ------------------------------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Preview / live**   | `policies` (current, filtered by scope)    | Policy Builder UI, "which students would this affect" admin tooling       | No — advisory only, before a drive is published                                                                |
| **Bound / snapshot** | `job_profiles.eligibility_policy_snapshot` | Student apply flow, eligibility dashboard, drive-publish batch precompute | Yes — this is the authoritative decision, and it's what gets recorded in `applications.eligibility_evaluation` |

The resolution step — "which policies in scope apply to this job profile, in what order" — happens **once**, at publish time, and gets baked into the snapshot. `evaluate()` itself never does scope-resolution against the live table for a bound evaluation; it just walks the frozen tree. This is deliberate: it means a student's eligibility can never silently change mid-drive because a coordinator edited an unrelated policy.

---

## 3. Function Contract

```
evaluate_single(student_id, job_profile_id) -> EligibilityResult
evaluate_batch(job_profile_id, student_ids: list[uuid] | None) -> dict[student_id, EligibilityResult]
```

`evaluate_batch` with `student_ids=None` defaults to every student in the job profile's eligible department/batch scope — this is what drive-publish precompute and the admin "eligible pool preview" both call.

### Response shape

```json
{
  "result": "eligible" | "ineligible" | "eligible_pending_approval",
  "reasons": [
    {
      "rule_id": "unlock_dream_via_1_5x",
      "reason_code": "DREAM_LOCKED_BELOW_1_5X",
      "human_readable": "Your current offer's CTC doesn't meet the 1.5x threshold required to unlock Dream applications.",
      "source": "tpc_policy"
    }
  ],
  "evaluated_against_policy_version": "usict-2026-27-v3",
  "evaluated_at": "2026-08-22T09:14:00Z"
}
```

`reasons` is populated for every outcome except a clean `eligible` with no matched restrictions — students should never see a wall of text when there's nothing to explain.

---

## 4. Core Data Structures

```python
@dataclass
class EvalContext:
    student: StudentSnapshot          # cgpa, active_backlog_count, attendance_percent,
                                       # department_id, reservation_category, gender
    offers: list[OfferSnapshot]       # tier_rank, ctc_amount, status
    debarments: list[DebarmentSnapshot]
    applications: list[ApplicationSnapshot]   # for cooldown / per-tier count checks
    job_profile: JobProfileSnapshot   # tier, ctc_amount, company_criteria
    now: datetime                      # injected, never read from system clock — see §16

@dataclass
class PolicyOutcome:
    rule_id: str
    action: Literal["allow","deny","require_approval","restrict_to_subset","flag_for_review"]
    reason_code: str | None
    source: Literal["tpc_policy","company_criteria"]

@dataclass
class EligibilityResult:
    result: Literal["eligible","ineligible","eligible_pending_approval"]
    reasons: list[EligibilityReason]
    evaluated_against_policy_version: str
    evaluated_at: datetime
```

`now` being an injected parameter rather than an internal `datetime.now()` call is not a stylistic nitpick — it's what makes replay testing possible (§16) and what lets a `within_window` predicate be evaluated correctly during an audit of a decision made days or months earlier.

---

## 5. The Interpreter — Condition Tree Walking

Structurally identical to a tree-walking interpreter over the AND/OR/NOT + predicate schema from the main PRD (§5.4) — same shape as evaluating an expression AST, just with eligibility predicates as the terminal nodes instead of arithmetic.

```python
def eval_condition(node: dict, ctx: EvalContext) -> bool:
    if node.get("op") == "AND":
        return all(eval_condition(child, ctx) for child in node["children"])
    if node.get("op") == "OR":
        return any(eval_condition(child, ctx) for child in node["children"])
    if node.get("op") == "NOT":
        return not eval_condition(node["children"][0], ctx)

    handler = PREDICATE_REGISTRY.get(node["predicate"])
    if handler is None:
        raise UnknownPredicateError(node["predicate"])   # see §12 for how this is handled at the caller
    return handler(node, ctx)
```

`all()`/`any()` over a generator short-circuits naturally in Python — an `AND` branch stops at the first `False`, an `OR` branch stops at the first `True`. This matters once predicates get expensive (e.g., a predicate that walks `ctx.applications` to count tier history) — cheap predicates should be ordered first in authored condition trees where possible, though this is an authoring-time optimization hint, not something the interpreter enforces.

---

## 6. Predicate Registry

Every predicate is a pure function `(node, ctx) -> bool`. None of them touch the database directly — all data comes pre-fetched into `EvalContext` (see §10 on why).

| Predicate                   | Semantics                                                                       | Null/missing-data behavior                                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cgpa`                      | Compare `ctx.student.cgpa` against `node.value` using `node.op_cmp`             | `cgpa is None` → **fail** (never silently pass), reason `DATA_INCOMPLETE_CGPA`                                                                                                                                                                 |
| `active_backlog_count`      | Compare backlog count                                                           | Defaults to 0 if null (backlog absence is a safe default, unlike CGPA)                                                                                                                                                                         |
| `attendance_percent`        | Compare attendance                                                              | Null → fail, reason `DATA_INCOMPLETE_ATTENDANCE`                                                                                                                                                                                               |
| `has_active_debarment`      | True if any non-expired debarment exists in scope                               | N/A — absence of rows is a valid "false"                                                                                                                                                                                                       |
| `has_no_offer`              | True if no `accepted` offer exists                                              | N/A                                                                                                                                                                                                                                            |
| `current_offer_tier`        | Compare the tier rank of the student's best accepted offer against `node.value` | No accepted offer → predicate treated as not-applicable (see below)                                                                                                                                                                            |
| `new_ctc_multiplier`        | `job_profile.ctc_amount >= node.value * base_offer_ctc`                         | Requires an existing accepted offer as `base`; if none exists, this predicate is skipped and the enclosing `OR` branch (the "or has no offer at all" clause) is what actually passes — see the `unlock_dream_via_1_5x` example in the main PRD |
| `applied_count_in_tier`     | Count of this season's applications in a given tier vs threshold                | N/A                                                                                                                                                                                                                                            |
| `days_since_last_rejection` | Cooldown check                                                                  | No prior rejection → predicate passes trivially (cooldown doesn't apply)                                                                                                                                                                       |
| `reservation_category_in`   | Membership check                                                                | Null category → fail closed unless the rule explicitly includes null as a valid match                                                                                                                                                          |
| `within_window`             | `node.start <= ctx.now <= node.end`                                             | N/A, uses injected `now`                                                                                                                                                                                                                       |

**Rule for predicate authors (enforced by write-time schema validation, §12):** every predicate that can encounter missing data must declare its null behavior explicitly rather than relying on this table as documentation alone — the validator should reject a saved policy that references a predicate with undefined null handling for a field that's nullable in the schema.

---

## 7. Multi-Policy Resolution & Precedence

A job profile's frozen snapshot typically contains several policies in scope (baseline eligibility + tier-lock + escalation-unlock + blacklist + any company-layered criteria). Each is evaluated independently, then combined:

```python
def resolve(job_profile_snapshot, ctx: EvalContext) -> EligibilityResult:
    outcomes: list[PolicyOutcome] = []

    for policy in job_profile_snapshot.policies:
        condition_true = eval_condition(policy.condition, ctx)
        resolved_action = policy.action if condition_true else policy.on_fail_action
        if resolved_action is not None:            # None = this policy abstains, no opinion
            outcomes.append(PolicyOutcome(policy.rule_id, resolved_action, policy.reason_code, policy.source))

    blocking = [o for o in outcomes if o.action == "deny"]
    if blocking:
        return EligibilityResult("ineligible", to_reasons(blocking), ...)

    pending = [o for o in outcomes if o.action == "require_approval"]
    if pending:
        return EligibilityResult("eligible_pending_approval", to_reasons(pending), ...)

    allowed = [o for o in outcomes if o.action == "allow"]
    if allowed:
        return EligibilityResult("eligible", to_reasons(allowed) if is_narrow_allow else [], ...)

    # No policy explicitly allowed this student — fail closed.
    return EligibilityResult("ineligible", [Reason("NO_MATCHING_ELIGIBILITY_POLICY")], ...)
```

**Precedence order, most restrictive wins:** `deny` > `require_approval` > `allow`. `restrict_to_subset` and `flag_for_review` are side-channel — they never determine the top-level `result`; `flag_for_review` always fires an audit event regardless of outcome, and `restrict_to_subset` attaches a `restriction` payload to an otherwise-eligible result rather than blocking (e.g., "eligible, but this round is Day-2 gated").

**Fail-closed by design:** if zero policies produce an `allow` and none produce a `deny`, the default is `ineligible`, not `eligible`. A missing baseline-eligibility policy is a configuration bug — it should surface as every student being blocked (loud, gets fixed immediately) rather than every student being let through (silent, discovered only after a dispute or an audit).

---

## 8. Layering TPC Policy with Company Criteria

Company-proposed criteria (`job_profiles.company_criteria`, e.g. branch whitelist, min-CGPA-above-floor) are **compiled into synthetic policy entries at publish time**, tagged `source: "company_criteria"`, and appended into the same `eligibility_policy_snapshot` list that TPC-authored policies live in. This keeps `evaluate()` a single uniform algorithm — there's no separate code path for "check the TPC rules, then separately check what the company asked for."

The compilation step (part of drive-publish, not part of `evaluate()` itself) enforces the narrowing-only constraint from the main PRD: a company criterion can only ever resolve to `deny`/`require_approval` on top of what TPC policy already allows, never to `allow` on its own. Concretely, every compiled company-criteria policy has `action: "deny"` and `on_fail_action: null` — it can veto, it can never independently grant eligibility.

Tagging the source matters for UX: a student blocked by a TPC-wide CGPA floor and a student blocked by one specific recruiter's branch restriction should see visibly different messaging, and an admin auditing a dispute needs to know immediately which layer produced the block.

---

## 9. Batch Evaluation

**Design decision, stated plainly: batch mode does _not_ compile the JSONB condition tree into SQL.** That's a much harder problem (translating arbitrary AND/OR/NOT predicate trees — some requiring joins and aggregates like `applied_count_in_tier` — into correct, performant WHERE clauses) than the payoff justifies for likely tenant scale. Instead:

1. **One bulk query** fetches `EvalContext` for every target student in the batch — a single join across `students`, `offers` (accepted only), `debarments` (active only), `applications` (current season) — instead of one query per student.
2. **A plain in-process loop** runs `resolve()` against each in-memory context.

This gets you O(1) database round trips and O(n) in-process compute, which for a few thousand students is low-single-digit-second work in Python — the actual bottleneck at that scale is almost always the DB round trip count, not the tree-walk itself. If a future tenant's scale genuinely makes the in-process loop the bottleneck, the next lever is parallelizing the loop (the evaluations are embarrassingly parallel, no shared mutable state), not a SQL compiler — worth deferring that decision until it's an observed problem, not a speculative one.

---

## 10. Re-evaluation Triggers Beyond Apply-Time

`evaluate()` doesn't only run when a student clicks "apply." Two other triggers matter:

- **`offer_acceptance`** — when a student accepts an offer, `student_lock_state` updates via the DB trigger (already handled at the schema layer). Immediately after, the backend should re-run `evaluate_single()` against every one of that student's other **active** (`applied`/`shortlisted`) applications. Any that now resolve to `ineligible` (e.g., they just locked into Super Dream and had a pending Mass application) get transitioned to `withdrawn` with `reason_code: SYSTEM_WITHDRAWN_TIER_LOCK` — never silently deleted, and the student gets notified, not just discovers it later.
- **`result_declaration`** — lighter touch: primarily a check that a round-clearing action doesn't itself violate a tier-lock rule established after the student applied (rare, but possible if a policy changed between apply and result). Recommend this run the same `evaluate_single()` call defensively before finalizing a result, rather than building separate logic.

---

## 11. Error Handling & Data-Quality Fallbacks

Two different moments need two different defenses:

1. **Write-time (primary defense):** when a coordinator saves a policy as `is_active = true`, validate the condition tree's predicate names against `PREDICATE_REGISTRY` and check that every comparison's value type matches the predicate's expected type. Reject the save with a specific error, not a generic one — a non-engineer needs to know _which_ block of the visual builder is wrong.
2. **Eval-time (defensive backstop):** if `evaluate()` still encounters an unknown predicate (e.g., engine version drift — a predicate was deprecated after the policy was authored), that one policy is skipped (treated as abstaining, per §7), the incident is logged to `audit_events` as `event_type: policy_evaluation_error`, and — critically — the student-facing call does **not** 500. A single malformed policy should never take down the apply flow for everyone; it should degrade to "one fewer opinion in the resolution," which, combined with fail-closed defaults, tends toward the safer failure mode anyway.

---

## 12. Caching Strategy

- **Policy snapshots** (`job_profiles.eligibility_policy_snapshot`) are immutable once a drive is published — cache aggressively, invalidate never (a new snapshot means a new job profile version, not a mutation).
- **Student context** (`EvalContext`) should not be cached beyond a single request/batch run — offers and debarments can change at any time, and a stale eligibility read is exactly the kind of bug that turns into a placement-season dispute.

---

## 13. Audit & Observability

- Every `student_apply_attempt` evaluation that resolves to anything other than a clean `eligible` writes an `audit_events` row (`event_type: eligibility_evaluated`), keeping volume proportional to actual friction rather than every dashboard render.
- `applications.eligibility_evaluation` stores the frozen result at the moment an application was actually submitted — this is the record that matters for a specific dispute, distinct from `audit_events`, which is the broader trace of every evaluation attempt including ones that never became an application.
- **Replay guarantee:** given an `audit_events` entry (or an `applications.eligibility_evaluation` record) plus the exact `evaluated_against_policy_version`, re-running `evaluate()` against a reconstructed context must reproduce the identical result. This is the property that makes a dispute resolvable with "here's exactly why," not "we're not sure, the rules might have changed since then."

---

## 14. Testing Requirements

- **Golden suite:** one fixture per predicate type, plus the composite trees from the main PRD (mass/dream/super-dream ladder, 1.5x unlock, no-downgrade), each run against a matrix of synthetic student states with an expected `EligibilityResult`.
- **Property tests:** `evaluate()` must be a pure function of `(context, policy_snapshot)` — same inputs, same output, always. This is exactly why `now` is injected rather than read from the system clock (§4) — without that, a `within_window` predicate would make the function non-deterministic and untestable.
- **Replay tests as CI, not aspiration:** pull a sample of real (or seeded) `applications.eligibility_evaluation` records, reconstruct the context and policy version, re-run, and assert byte-identical output. This should run in CI, not just be a design goal in a document.

---

## 15. Performance Targets

| Scenario                                           | Target                              |
| -------------------------------------------------- | ----------------------------------- |
| Single `evaluate_single()` call (apply-time gate)  | p95 < 150ms including context fetch |
| Batch precompute, ~2,000 students, one job profile | < 5s end-to-end                     |
| Policy Builder "preview affected students"         | < 3s for a full department          |

---

## 16. Open Questions

- Should `flag_for_review` outcomes surface anywhere in the admin UI proactively (a live queue), or only be discoverable via `audit_events` query? Leaning toward a queue — a flag nobody looks at isn't actually a safeguard.
- `restrict_to_subset` is specified loosely in this document (§7) because no concrete use case has forced its exact payload shape yet — worth deferring a firm schema until the Day-1/Day-2 slotting feature is actually being built, rather than guessing now.
- Parallelizing batch evaluation (§9) is noted as a future lever but not scoped — worth a follow-up spec only once real tenant scale makes it necessary.

---

_Next natural follow-up: the drive-publish "compile" step that resolves scope-matched `policies` + `company_criteria` into the frozen `eligibility_policy_snapshot` — this document assumes that step exists but doesn't spec it, since it's a distinct piece of logic from `evaluate()` itself._
