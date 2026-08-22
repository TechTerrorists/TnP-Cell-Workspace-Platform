# PlacementOS — FastAPI Backend Architecture Plan

### Companion to: engineDesign.md (PRD v1.1), evalFunc.md (evaluate() spec), server/migrations/migration001.sql

**Status:** Planning draft — no code written yet
**Stack (decided):** FastAPI + Pydantic v2 · PostgreSQL/Supabase (per-instance) · Supabase Auth (`auth.users`) · Next.js web front

---

## 1. Guiding Principles

1. **Config over code** — nothing that varies per college lives in Python; the rulebook is data (`policies.condition`), the interpreter is shared.
2. **`evaluate()` is pure** — same `(context, policy_snapshot)` in → same result out. `now` is always injected.
3. **Fail closed** — missing policy match = ineligible; unknown predicate = skip policy + audit log, never a 500 on the apply path.
4. **Explain everything** — every adverse decision returns structured reasons with machine codes + human-readable text.
5. **RLS as defense-in-depth, RBAC as the primary gate** — the API enforces authorization explicitly (testable, friendly 403s); RLS underneath catches mistakes.
6. **Audit writes are unforgeable** — only the service-role client writes to `audit_events`; no authenticated insert path exists by design.

---

## 2. Tech Stack & Key Libraries

| Concern            | Choice                                   | Notes                                                                 |
| ------------------ | ---------------------------------------- | --------------------------------------------------------------------- |
| Framework          | FastAPI                                  | async endpoints, dependency injection for authz                        |
| Validation/models  | Pydantic v2                              | discriminated unions for condition trees; strict Decimal for CTC/CGPA  |
| DB access          | SQLAlchemy 2 (async) + asyncpg           | two pools — see §5                                                    |
| Migrations         | Plain SQL files (existing pattern)       | reuse `server/migrations/*.sql`; track applied version in `institution_settings.schema_version` |
| Auth               | Supabase JWT verification                | JWKS fetch from project, verify RS256, resolve `memberships` per request |
| Storage            | Supabase Storage                         | resumes/documents via signed URLs; API never proxies file bytes        |
| Background jobs    | FastAPI BackgroundTasks first            | offer-acceptance cascade, notifications later (§11); no broker needed at pilot scale |
| Testing            | pytest + pytest-asyncio                  | Postgres via testcontainers with migrations applied                    |

---

## 3. Project Layout

```
server/
├── migrations/                  # existing .sql files (source of truth)
├── pyproject.toml
├── fastapiDesign.md             # this document
└── app/
    ├── main.py                  # app factory, router mounting, lifespan (pool init)
    ├── core/
    │   ├── config.py            # Settings (env-driven): SUPABASE_URL, JWKS, DB DSNs, season default
    │   ├── security.py          # JWT verify, RequestPrincipal extraction
    │   ├── deps.py              # auth dependencies: require_role([...]), require_dept_access()
    │   ├── db.py                # dual pool setup: user_pool (authenticated role) + service_pool
    │   └── exceptions.py        # ProblemDetail errors: 403 forbidden, 409 conflict, 422 validation
    ├── models/                  # Pydantic schemas ONLY (no ORM models — see §6)
    │   ├── common.py            # SeasonStr, MoneyDecimal, paginated envelopes
    │   ├── student.py
    │   ├── company.py
    │   ├── drive.py             # Drive, JobProfile, Round (+ status literals from check constraints)
    │   ├── policy.py            # ConditionNode union, PolicyIn/Out, snapshot shapes
    │   ├── application.py       # Application, EligibilityEvaluation (frozen result shape)
    │   ├── offer.py             # Offer, LockState, consequence previews
    │   ├── override.py
    │   └── nirf.py
    ├── engine/                  # the product — port of evalFunc.md, zero I/O
    │   ├── context.py           # EvalContext dataclasses (StudentSnapshot, OfferSnapshot, ...)
    │   ├── predicates.py        # PREDICATE_REGISTRY: name -> pure fn(node, ctx) -> bool, w/ null-behavior declarations
    │   ├── evaluator.py         # eval_condition(), resolve(), evaluate_single(), evaluate_batch()
    │   ├── compile_snapshot.py  # drive-publish step: scope-match live policies + compile company_criteria → frozen snapshot
    │   └── errors.py            # UnknownPredicateError, DataIncompleteError
    ├── repositories/            # thin SQL layer (SQLAlchemy Core text queries), one module per aggregate
    │   ├── students.py          # incl. bulk EvalContext fetch (single join query — evalFunc §9)
    │   ├── policies.py
    │   ├── drives.py
    │   ├── applications.py      # incl. bulk fetch of active applications for cascade re-eval
    │   ├── offers.py
    │   ├── overrides.py
    │   ├── debarments.py
    │   └── audit.py             # service-pool ONLY — enforced by module-level pool binding
    ├── services/                # business logic orchestrating repos + engine (transaction boundaries here)
    │   ├── apply_flow.py        # apply gate: build ctx → evaluate_single → insert frozen evaluation
    │   ├── publish_flow.py      # snapshot compile + freeze + audit
    │   ├── offer_flow.py        # accept/decline + consequence preview computation
    │   ├── cascade.py           # post-offer-acceptance re-evaluation → system withdrawals (evalFunc §10)
    │   ├── documents.py         # storage signed URLs + verification state machine
    │   └── nirf.py              # field-mapping expression evaluation → report snapshots
    ├── routers/                 # thin HTTP layer: parse → authorize → call service → shape response
    │   ├── auth.py  students.py  documents.py  companies.py
    │   ├── drives.py  job_profiles.py  rounds.py
    │   ├── eligibility.py  applications.py  offers.py
    │   ├── overrides.py  debarments.py  policies.py
    │   ├── nirf.py  audit.py  institution.py
    │   └── health.py
    ├── workers/
    │   └── scheduler.py         # deadline reminders, offer expiry sweeps (Phase 2)
    └── tests/
        ├── engine/              # golden fixtures + property tests (no DB needed — engine is pure)
        ├── flows/               # apply gate, publish, cascade against testcontainers PG
        └── replay/              # CI replay tests: stored eligibility_evaluation records re-run byte-identical
```

Layering rule: `routers → services → {repositories, engine}`. The **engine never imports** repositories or FastAPI — it must stay a pure, independently testable package.

---

## 4. Auth & Authorization

**RequestPrincipal** — resolved once per request from the Supabase JWT:

```
RequestPrincipal:
  user_id: uuid                      # auth.uid()
  roles: set[Role]                   # Literal[...] matching memberships.role check constraint
  department_ids: set[uuid]          # from dept_coordinator memberships
  student_id: uuid | None            # resolved lazily from students.user_id when role == 'student'
  company_id: uuid | None            # resolved from company_recruiters when role == 'company_recruiter'
```

Dependencies (mirroring the SQL helpers in migration001.sql):

- `require_roles("tpc_super_admin", "platform_admin")` → maps to `has_role()`
- `require_department_access(department_id)` → maps to `has_department_access()`
- `require_recruiter_of(company_id)` → maps to `is_company_recruiter_for()`
- `get_current_student()` → resolves the caller's own student row or 403

App-layer column restriction (deferred by RLS, migration001.sql L619): student self-update goes through an explicit `StudentSelfUpdate` model that only exposes phone, gender, metadata — never cgpa/backlogs/roll_number.

---

## 5. Database Access Strategy — Two Pools

| Pool            | Connects as        | Used for                                                              |
| --------------- | ------------------ | --------------------------------------------------------------------- |
| **user_pool**   | `authenticated` role | all request-scoped queries. Per transaction: `SET LOCAL request.jwt.claims = '<jwt>'` so RLS evaluates with the real caller |
| **service_pool**| `service_role`     | audit_events inserts, template/NIRF seeding, batch context fetches that RLS would needlessly filter (e.g., admin batch-eval already passes role checks at the router) |

Rules:

1. `repositories/audit.py` is hard-bound to `service_pool` at import time — the type checker prevents accidental use of the user pool there.
2. Every service function receives the principal and opens transactions explicitly; services own commit/rollback boundaries.
3. RLS failures surface as empty results / permission errors — services translate them into explicit 403s rather than leaking empty-list success.

---

## 6. Pydantic Model Layer Notes

- **Enums from check constraints** — define once as `Literal` types (or `StrEnum`) in `models/common.py`, mirroring migration001.sql exactly: `DriveStatus`, `ApplicationStatus`, `RoundResult`, `PolicyAction`, `TriggerPoint`, `VerificationStatus`, `MembershipRole`, `DebarmentScope`. A test asserts parity against the live schema.
  **Exception — offer states (D2):** `OfferStatus` is *not* a static enum. It's validated at runtime against the tenant's `institution_settings.settings.offer_workflow` config; only the reserved system keys (`accepted`, `withdrawn`, `expired`) are hardcoded. Transitions are validated against the configured state machine, not a Literal type.
- **Money & grades** — `cgpa: Decimal (ge=0, le=10)` (numeric(4,2)), `ctc_amount: Decimal` (numeric(12,2)). Never floats — the 1.5× multiplier comparison must be exact.
- **Condition trees** — recursive discriminated union:

```
ConditionNode = AndNode(op="AND", children=[...])
              | OrNode(op="OR", children=[...])
              | NotNode(op="NOT", children=[...])
              | PredicateNode(predicate: str, op_cmp: str | None, value: Any,
                              base: str | None, start/end: datetime | None)
```

  Saving a policy runs this through a validator that checks `predicate ∈ PREDICATE_REGISTRY` and value-type compatibility (evalFunc §11 write-time defense). Rejection errors name the offending block for the UI.
- **EligibilityEvaluation** — frozen result shape stored verbatim into `applications.eligibility_evaluation`: `{result, reasons[], evaluated_against_policy_version, evaluated_at}`. Model is immutable (`frozen=True`) to signal its snapshot semantics.

---

## 7. Engine Module (port of evalFunc.md)

- `EvalContext` built entirely from one bulk query (students ⨝ accepted offers ⨝ active debarments ⨝ current-season applications) — O(1) round trips per batch.
- `resolve()` implements precedence: deny > require_approval > allow; `restrict_to_subset`/`flag_for_review` are side-channels; zero allows → fail-closed ineligible.
- Company criteria compiled at publish time into synthetic deny-only policies tagged `source: "company_criteria"` (never independent allows).
- Unknown predicate at eval time → policy abstains + `policy_evaluation_error` audit event; apply path still succeeds/fails normally otherwise.
- Snapshot caching: parsed snapshots cached in-process keyed by `eligibility_policy_version` (immutable — invalidate never). `EvalContext` is never cached across requests.
- Targets carried over from evalFunc §15: single eval p95 < 150ms; 2,000-student batch < 5s.

---

## 8. API Surface (v1 endpoint map)

All routes under `/api/v1`. Roles in brackets.

### Auth & Institution
| Route | Purpose |
|---|---|
| `GET /auth/me` [any] | principal + memberships + resolved student/company identity |
| `GET/PATCH /institution/settings` [super_admin write] | branding, feature flags, schema_version read |

### Students & Documents
| Route | Purpose |
|---|---|
| `GET /students` [admin, dept-scoped] | list/filter/paginate |
| `GET /students/{id}` [admin-scope or self] | profile + lock state |
| `PATCH /students/{id}` [self] | restricted columns only (phone, gender, metadata) |
| `POST /students/bulk-import` [super_admin] | exam-cell CSV sync → academic_history rows w/ source='bulk_import' |
| `GET /students/{id}/academic-history` [admin-scope] | change log |
| `POST /documents` [self] | register upload (returns storage signed URL) |
| `POST /documents/{id}/verify·reject` [coordinator+] | verification state machine + rejection_reason |
| `POST /debarments` / `GET /debarments/{student_id}` [coordinator+, self-read] | reason-coded restrictions |

### Policies (Policy Builder backend)
| Route | Purpose |
|---|---|
| `GET /policies?season=` [any authenticated] | list (students may read — dashboard explainability) |
| `POST /policies` [super_admin] | validate condition tree → save new version |
| `POST /policies/{id}/clone-from-template` [coordinator+] | template library flow |
| `GET /policy-templates` [coordinator+] | shipped starter pack |

### Drives → Publish Pipeline
| Route | Purpose |
|---|---|
| `POST /drives` [recruiter→pending_tpc_approval, admin→draft] | initial-status restriction enforced app-layer (per RLS note) |
| `PATCH /drives/{id}` [admin] | transitions incl. approve recruiter request |
| `PUT /drives/{id}/job-profiles` [admin] | upsert profiles, bind tiers, CTC, max_applications_allowed |
| `POST /rounds` [admin] | sequence_no ordering |
| `POST /drives/{id}/publish` [admin] | **compile_snapshot()**: scope-resolve active policies + compile company_criteria → freeze `eligibility_policy_snapshot` + version tag → audit event |
| `POST /drives/{id}/close·cancel` [admin] | terminal states |

### Eligibility & Applications
| Route | Purpose |
|---|---|
| `GET /me/eligibility` [student] | dashboard: batch-eval over open published job profiles → eligible/ineligible-with-reasons/pending per profile. Response includes `evaluated_at` + `policy_version`; client caches per session (D5) — SPA navigation serves cache, full page load refetches, Refresh button forces a call |
| `GET /job-profiles/{id}/eligible-preview` [admin] | Policy Builder "which students qualify" — same evaluate_batch |
| `POST /applications` [student] | **apply gate**: window check → evaluate_single → eligible: insert w/ frozen evaluation · ineligible: 403 + reasons · pending_approval: insert flagged + auto-create override request |
| `GET /applications` [self / admin / recruiter-of-drive] | scoped lists |
| `PATCH /application-round-results` [recruiter-of-drive] | pending/cleared/rejected/no_show + feedback |
| `POST /applications/{id}/withdraw` [self] | voluntary withdrawal |

### Offers & Locks
| Route | Purpose |
|---|---|
| `POST /offers` [recruiter-of-drive] | extend against an application |
| `GET /offers/{id}/consequences` [self] | preview BEFORE decide: "accepting locks you out of Mass/Dream" (tier-comparison vs current best) |
| `GET /me/offer-actions` [self] | tenant workflow config: which decision actions exist (hold y/n, compulsory-accept), labels, transition map — drives the offer UI dynamically (D2) |
| `POST /offers/{id}/{action}` [self, within window] | action validated against tenant workflow config; triggers `sync_student_lock_state` (DB) on `accepted` + **cascade re-eval** (app): active applications now violating tier rules → withdrawn w/ SYSTEM_WITHDRAWN_TIER_LOCK + notification row |
| `POST /offers/{id}/expire-sweep` [internal/scheduler] | expired status sweep |

### Overrides (appeal flow)
| Route | Purpose |
|---|---|
| `POST /overrides` [student] | request exception, mandatory justification |
| `GET /overrides?status=pending` [approver+] | decision queue |
| `POST /overrides/{id}/approve·reject` [approver+] | decision_notes required; audit event; approval flips pending-approval application to applied |

### Audit, NIRF, Ops
| Route | Purpose |
|---|---|
| `GET /audit-events?entity_type=&entity_id=&actor_id=` [admin/auditor] | read-only dispute trail |
| `POST /nirf/reports/generate` [super_admin] | evaluate `nirf_field_mappings.mapping_expression` → `nirf_report_snapshots` |
| `GET /nirf/reports/{year}` [super_admin] | retrieval/export prep |
| `GET /health` | liveness + schema_version check |

---

## 9. Key Flow Walkthroughs

**Apply gate (hottest path):**
1. Router: `require_student()` → service `apply_flow.submit(student_id, job_profile_id)`
2. Checks: drive published, within_window (injected now), no duplicate (unique constraint backstop), resume verified
3. Bulk-fetch EvalContext (single query), run `evaluate_single` against cached snapshot
4. Branch on result → insert application (frozen evaluation NOT NULL — schema enforces we can't skip the gate) / 403 with reasons / create override-linked pending application
5. Non-clean outcomes → `eligibility_evaluated` audit event (service-role pool)

**Publish:** idempotent-ish compile — reads active policies for season matched by scope jsonb, compiles company_criteria into deny-only synthetics, writes snapshot + `eligibility_policy_version` (e.g. `v3-2026-27`), audit `drive_published`.

**Acceptance cascade:** offer accept → DB trigger updates lock state → background task re-runs evaluate_single over the student's other `applied/shortlisted` applications → violators transitioned to `withdrawn` with reason code → `notifications` row written (D1; email delivery is a Phase-2 worker).

---

## 10. Error Handling Contract

Consistent RFC-7807-style problem detail responses:

- `403 ELIGIBILITY_BLOCKED` — carries the full `reasons[]` payload (the student UI renders these directly)
- `409 DUPLICATE_APPLICATION`, `409 WINDOW_CLOSED`, `409 LOCK_STATE_CONFLICT`
- `422 POLICY_VALIDATION_FAILED` — names the condition-tree block + predicate error (for the builder UI)
- `500` never leaks engine internals; engine errors degrade per evalFunc §11 instead

---

## 11. Background Work (Phase-ordered)

- **Pilot:** FastAPI BackgroundTasks — acceptance cascade, audit fan-out, notification queue writes
- **Phase 2:** lightweight scheduler (offer expiry sweeps, deadline reminders) — still no external broker; revisit Celery/arq only when a real need appears

---

## 12. Testing Strategy (from evalFunc.md §14 — non-negotiable)

1. **Golden suite:** fixture per predicate + composite trees (ladder, 1.5× unlock, no-downgrade) × matrix of student states → expected `EligibilityResult`. Pure-Python, runs in milliseconds.
2. **Property tests:** purity of evaluate() (same inputs → same output), determinism with injected `now`.
3. **Replay tests in CI:** seed real-shaped `applications.eligibility_evaluation` records, reconstruct context + policy version, assert byte-identical output.
4. **Flow tests:** testcontainers Postgres with migration001.sql applied — apply gate, publish freeze, cascade withdrawal, override approval flip.
5. **Schema-parity test:** assert every Pydantic Literal enum matches the corresponding SQL check constraint (catches drift).

---

## 13. Configuration & Deployment Notes

- Settings via env/pydantic-settings: `DATABASE_URL_USER_POOL`, `DATABASE_URL_SERVICE_POOL`, `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `DEFAULT_SEASON`
- One container image deployed per college instance; instance identity comes from env, never from code
- Migration runner: applies `server/migrations/*.sql` in order, records tag in `institution_settings.schema_version`; control-plane registry (external, tiny) tracks which instances are on which version

---

## 14. Resolved Decisions

### D1 — Notifications: in-app table now, email later ✅ DECIDED
New `notifications` table (next migration): `id uuid`, `recipient_user_id uuid → auth.users`, `event_type text` (`OFFER_RECEIVED`, `APPLICATION_WITHDRAWN_TIER_LOCK`, `ROUND_RESULT`, `DEADLINE_REMINDER`, ...), `payload jsonb`, `read_at timestamptz null`, `created_at`. Written by services via service-pool alongside audit events. Email/push delivery arrives as a Phase-2 worker scanning unsent notifications behind a `DeliveryChannel` interface — no flow code changes needed then.

### D2 — Offer decision states are tenant-configurable ✅ DECIDED
Offer lifecycle varies per college (hold allowed y/n, compulsory-accept policies, custom interim states) — so per the config-over-code bet, the **offer workflow itself is data**, not a hardcoded enum.

Design:
- **Config home:** `institution_settings.settings.offer_workflow` (jsonb already exists on the singleton):
  ```
  {
    "states": [
      { "key": "extended",  "label": "Offer Extended", "kind": "system", "terminal": false },
      { "key": "held",      "label": "On Hold",        "kind": "student_action", "terminal": false },
      { "key": "accepted",  "label": "Accepted",       "kind": "system", "terminal": true }
    ],
    "transitions": { "extended": ["held","accepted","declined"], "held": ["accepted","declined"] },
    "rules": {
      "allow_hold": true,
      "compulsory_accept": false,
      "hold_extends_deadline": false,
      "accept_locks_tier": true
    }
  }
  ```
- **Reserved system keys:** `accepted`, `withdrawn`, `expired` are fixed — the lock-state trigger keys on `accepted`, expiry sweeps on `expired`. Colleges can add/rename/remove *interim* states (`held`, `awaiting_approval`, ...) freely.
- **DB:** migration replaces `offers.status`'s static CHECK with a broader one (non-empty text + must be a known key); authoritative validation moves to Pydantic at runtime against the loaded tenant config. Invalid transition attempts → `409 INVALID_OFFER_TRANSITION`.
- **Engine impact:** none — predicates care about `status == 'accepted'` only, which is reserved.
- Ship default = current five-state lifecycle so existing behavior is just the default config.

### D3 — Batch-eval authorization split ✅ DECIDED
Student dashboard (`GET /me/eligibility`) runs on the **user_pool** (RLS enforced, narrow queries, defense-in-depth on a public path). Admin batch paths (`eligible-preview`, publish precompute) run on the **service_pool** after strict router-level role checks — keeps batch inside evalFunc §15's <5s budget without RLS-per-row cost.

### D4 — Repositories: SQLAlchemy Core `text()` ✅ DECIDED
Hand-written SQL stays canonical (migration file is source of truth); Core provides pooling, transaction scoping, and result typing. ORM/unit-of-work banned — repositories execute statements, services own boundaries.

### D5 — Eligibility computed on-demand + client-side session caching ✅ DECIDED
No server-side persistence of dashboard results. Caching contract (frontend):

- Response carries `evaluated_at` (+ `policy_version`) so clients can display freshness.
- Client caches the payload for the **browser session**: SPA navigation serves from cache — navigating between routes never re-calls the endpoint.
- A **full page load always refetches** (fresh call on boot, replacing any persisted copy) — so stale data never outlives a refresh.
- A visible **Refresh button** issues an explicit force-refetch at any time.
- Optional polish: `ETag`/`If-None-Match` on the endpoint so forced refreshes are cheap when nothing changed.
