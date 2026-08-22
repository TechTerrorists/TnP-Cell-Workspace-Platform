-- =====================================================================
-- PlacementOS — Single-Tenant Instance Schema
-- Supersedes: placementos_schema.sql (shared multi-tenant / RLS-isolated)
--
-- DEPLOYMENT MODEL
--   One Postgres/Supabase instance is provisioned per college. The
--   instance itself is the tenant boundary — there is no tenant_id
--   anywhere in this schema, and no cross-college query is ever possible
--   by construction, not by RLS discipline. auth.users is also naturally
--   siloed per-instance if each college gets its own Supabase project.
--
--   New college  →  run this full migration set against a fresh instance.
--   Product update →  run new migration files against every existing
--                      instance (via your deploy tooling, iterating a
--                      small external registry of instance connection
--                      strings — that registry is NOT part of this
--                      schema; it's a separate, tiny control-plane store
--                      you own, mapping college → instance → schema
--                      version → billing status).
--
--   SEEDING ACROSS INSTANCES
--   `policy_templates` and `nirf_field_mappings` used to be global,
--   shared tables in the multi-tenant design. Now every instance holds
--   its own local copy, seeded at provisioning time and refreshed by
--   later migrations. Both tables carry a stable natural key
--   (`template_key`, `(nirf_cycle_year, field_key)`) specifically so
--   seed migrations can use `insert ... on conflict (...) do nothing`
--   and never clobber a college's own customizations of a shipped
--   default. Writes to these two tables should happen via your
--   migration tooling's service-role connection (which bypasses RLS),
--   not through normal authenticated app roles — see §15.
-- =====================================================================

create extension if not exists pgcrypto;

-- =====================================================================
-- 1. INSTITUTION SETTINGS & RBAC
-- =====================================================================

-- Singleton table: exactly one row per instance, since the instance IS
-- the college. Enforced by a unique index on a constant expression
-- rather than a fixed id, so it still behaves like a normal table.
create table public.institution_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text,                                   -- used in branding/emails, not for routing between tenants
  settings jsonb not null default '{}',        -- branding, feature flags, tier-label overrides
  schema_version text,                          -- last migration tag applied — useful for your update tooling
  provisioned_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index institution_settings_singleton on public.institution_settings ((true));

-- No more tenant_id: a membership is just "this user has this role
-- (optionally scoped to a department) at this college."
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'platform_admin',      -- rare in this model — see note below
    'tpc_super_admin',
    'dept_coordinator',
    'approver',
    'auditor',
    'student',
    'company_recruiter'
  )),
  department_id uuid,       -- only meaningful when role = 'dept_coordinator'; FK added after departments exists
  created_at timestamptz not null default now(),
  unique (user_id, role, department_id)
);
-- Note on 'platform_admin': with per-instance isolation, your team's
-- normal path for support/migrations is infra-level access (Supabase
-- project credentials / service-role key), not an in-app login. Keep
-- this role available for the rare case you need a real logged-in
-- support view inside a specific college's console.

create index idx_memberships_user on public.memberships(user_id);

create or replace function public.has_role(p_roles text[])
returns boolean
language sql stable security definer
as $$
  select exists (
    select 1 from public.memberships
    where user_id = auth.uid() and role = any(p_roles)
  );
$$;

create or replace function public.has_department_access(p_department_id uuid)
returns boolean
language sql stable security definer
as $$
  select exists (
    select 1 from public.memberships
    where user_id = auth.uid()
      and (
        role in ('tpc_super_admin','approver','auditor','platform_admin')
        or (role = 'dept_coordinator' and department_id = p_department_id)
      )
  );
$$;

create or replace function public.is_company_recruiter_for(p_company_id uuid)
returns boolean
language sql stable security definer
as $$
  select exists (
    select 1 from public.company_recruiters
    where user_id = auth.uid() and company_id = p_company_id
  );
$$;

-- =====================================================================
-- 2. ACADEMIC STRUCTURE
-- =====================================================================

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                    -- 'CSE'
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.memberships
  add constraint fk_memberships_department
  foreign key (department_id) references public.departments(id) on delete set null;

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  code text not null,                           -- 'BTECH'
  name text not null,
  duration_years int not null default 4,
  created_at timestamptz not null default now(),
  unique (department_id, code)
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,  -- denormalized for fast RLS joins
  graduation_year int not null,
  label text not null,                          -- 'CSE 2027'
  season text not null,                         -- '2026-27' — the placement season this batch sits for
  created_at timestamptz not null default now(),
  unique (program_id, graduation_year)
);

-- =====================================================================
-- 3. TIERS (Mass / Dream / Super Dream / PPO ... fully college-defined)
-- =====================================================================

create table public.tiers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                    -- 'mass' | 'dream' | 'super_dream' | ... college-chosen
  label text not null,                          -- display name, editable independent of code
  rank int not null unique,                     -- ordering used by tier-comparison rules; higher = better
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 4. STUDENTS
-- =====================================================================

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,   -- null until the student claims/logs into their account
  batch_id uuid not null references public.batches(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,  -- denormalized from batch, for RLS
  roll_number text not null unique,
  full_name text not null,
  email text not null,
  phone text,
  gender text,                                  -- optional, feeds NIRF Outreach & Inclusivity if ever scoped in
  reservation_category text,                     -- college-configurable, optional
  cgpa numeric(4,2),
  active_backlog_count int not null default 0,
  attendance_percent numeric(5,2),
  is_debarred_cache boolean not null default false,      -- kept in sync by trigger on debarments, fast-path for the engine
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_students_batch on public.students(batch_id);
create index idx_students_department on public.students(department_id);

create table public.student_academic_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  changed_field text not null,                  -- 'cgpa' | 'active_backlog_count' | 'attendance_percent'
  old_value text,
  new_value text,
  source text not null default 'manual'
    check (source in ('manual','bulk_import','erp_sync')),
  changed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.student_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  doc_type text not null,                       -- 'resume' | 'marksheet' | 'id_proof' | ...
  storage_path text not null,                   -- path in Supabase Storage (also instance-local now)
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected')),
  verified_by uuid references auth.users(id),
  rejection_reason text,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 5. COMPANIES & RECRUITERS
-- =====================================================================

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now()
);

create table public.company_recruiters (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);

-- =====================================================================
-- 6. POLICY ENGINE  (still the actual product — see PRD §5)
-- =====================================================================

-- Product-shipped defaults, seeded per-instance and locally editable
-- thereafter. `template_key` is the stable natural key seed migrations
-- upsert against — a college's own edits to a cloned policy live in
-- `policies`, never here, so re-running a seed migration is always safe.
create table public.policy_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,            -- 'mass_dream_superdream_1_5x_ladder'
  name text not null,
  description text,
  category text,                                -- 'tier_lock' | 'escalation_unlock' | 'baseline_eligibility' | ...
  trigger text not null,
  condition jsonb not null,
  action text not null,
  product_version text,                          -- which product release shipped/last touched this template
  created_at timestamptz not null default now()
);

create table public.policies (
  id uuid primary key default gen_random_uuid(),
  season text not null,                         -- '2026-27' — policies are versioned per placement season
  rule_key text not null,                       -- stable human-readable key, e.g. 'unlock_dream_via_1_5x'
  version int not null default 1,
  trigger text not null
    check (trigger in ('drive_publish','student_apply_attempt','result_declaration','offer_acceptance')),
  scope jsonb not null default '{}',            -- { "tier": "dream", "department_id": "..." }
  condition jsonb not null,                     -- AND/OR/NOT predicate tree, see PRD §5.4
  action text not null
    check (action in ('allow','deny','require_approval','restrict_to_subset','flag_for_review')),
  on_fail_action text
    check (on_fail_action in ('allow','deny','require_approval','restrict_to_subset','flag_for_review')),
  reason_code text,                             -- shown to the student on the eligibility dashboard
  is_active boolean not null default true,
  cloned_from_template_id uuid references public.policy_templates(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (season, rule_key, version)
);

create index idx_policies_season_active on public.policies(season, is_active);

-- =====================================================================
-- 7. DRIVES, JOB PROFILES, ROUNDS
-- =====================================================================

create table public.drives (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete restrict,
  season text not null,
  title text not null,
  status text not null default 'draft'
    check (status in ('draft','pending_tpc_approval','published','closed','cancelled')),
  created_by uuid references auth.users(id),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_drives_season_status on public.drives(season, status);

create table public.job_profiles (
  id uuid primary key default gen_random_uuid(),
  drive_id uuid not null references public.drives(id) on delete cascade,
  tier_id uuid not null references public.tiers(id) on delete restrict,
  title text not null,
  ctc_amount numeric(12,2),
  ctc_currency text not null default 'INR',
  company_criteria jsonb not null default '{}',          -- recruiter-proposed, narrowing-only (PRD §5.1)
  eligibility_policy_snapshot jsonb,                      -- resolved condition tree(s) FROZEN at publish time — PRD §5.6
  eligibility_policy_version text,                        -- e.g. 'v3-2026-27', for audit replay
  max_applications_allowed int,
  created_at timestamptz not null default now()
);

create index idx_job_profiles_drive on public.job_profiles(drive_id);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  job_profile_id uuid not null references public.job_profiles(id) on delete cascade,
  sequence_no int not null,
  name text not null,                           -- 'OA' | 'GD' | 'Tech-1' | 'HR'
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (job_profile_id, sequence_no)
);

-- =====================================================================
-- 8. APPLICATIONS
-- =====================================================================

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  job_profile_id uuid not null references public.job_profiles(id) on delete cascade,
  status text not null default 'applied'
    check (status in ('applied','shortlisted','rejected','no_show','offered','withdrawn')),
  eligibility_evaluation jsonb not null,                  -- frozen evaluate() result at apply time — PRD §5.5
  applied_at timestamptz not null default now(),
  unique (student_id, job_profile_id)
);

create index idx_applications_student on public.applications(student_id);
create index idx_applications_job_profile_status on public.applications(job_profile_id, status);

create table public.application_round_results (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  round_id uuid not null references public.rounds(id) on delete cascade,
  result text not null default 'pending'
    check (result in ('pending','cleared','rejected','no_show')),
  feedback text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (application_id, round_id)
);

-- =====================================================================
-- 9. OFFERS & LOCK STATE
-- =====================================================================

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  tier_id uuid not null references public.tiers(id) on delete restrict,
  ctc_amount numeric(12,2) not null,
  ctc_currency text not null default 'INR',
  offer_type text not null default 'regular'
    check (offer_type in ('regular','ppo')),
  status text not null default 'extended'
    check (status in ('extended','accepted','declined','withdrawn','expired')),
  offer_letter_storage_path text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_offers_student_status on public.offers(student_id, status);

create table public.student_lock_state (
  student_id uuid primary key references public.students(id) on delete cascade,
  current_best_tier_id uuid references public.tiers(id),
  current_best_offer_id uuid references public.offers(id),
  is_locked boolean not null default false,
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- 10. DEBARMENT / BLACKLIST
-- =====================================================================

create table public.debarments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  scope text not null default 'global'
    check (scope in ('global','tier','drive')),
  scope_ref_id uuid,                            -- tier_id or drive_id, depending on `scope`
  reason_code text not null,                    -- 'SHORTLIST_NO_SHOW' | 'OFFER_RENEGED' | 'DISCIPLINARY' | ...
  notes text,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,                       -- null = permanent
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Composite index serving the "active debarments for student" lookup
-- (student_id = X AND (expires_at is null OR expires_at > now())).
-- A partial-index predicate can't call now() — STABLE, not IMMUTABLE
-- (42P17) — so the time filter lives in the query, not the index.
create index idx_debarments_student_expires on public.debarments(student_id, expires_at);

-- =====================================================================
-- 11. POLICY OVERRIDES / APPROVALS (PRD §5.7)
-- =====================================================================

create table public.policy_overrides (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  job_profile_id uuid not null references public.job_profiles(id) on delete cascade,
  requested_by uuid references auth.users(id),
  status text not null default 'pending'
    check (status in ('pending','approved','rejected')),
  justification text not null,                  -- mandatory, never a silent override
  decided_by uuid references auth.users(id),
  decision_notes text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- =====================================================================
-- 12. AUDIT LOG (append-only by omission — no update/delete RLS granted)
-- =====================================================================

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  event_type text not null,                     -- 'policy_created' | 'override_granted' | 'offer_status_changed' | ...
  entity_type text not null,                    -- 'student' | 'policy' | 'offer' | 'application' | ...
  entity_id uuid,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index idx_audit_events_entity on public.audit_events(entity_type, entity_id);

-- =====================================================================
-- 13. NIRF REPORTING MODULE (PRD §8)
-- =====================================================================

-- Ships as seed data with product releases (see header note). Natural
-- key (nirf_cycle_year, field_key) makes re-seeding on every instance
-- idempotent via `insert ... on conflict (...) do update`.
create table public.nirf_field_mappings (
  id uuid primary key default gen_random_uuid(),
  nirf_cycle_year int not null,                 -- submission year, e.g. 2027
  field_key text not null,                      -- 'go_placement_pct' | 'go_median_salary' | ...
  description text,
  mapping_expression jsonb not null,            -- how to compute this field from internal tables
  product_version text,
  created_at timestamptz not null default now(),
  unique (nirf_cycle_year, field_key)
);

create table public.nirf_report_snapshots (
  id uuid primary key default gen_random_uuid(),
  nirf_cycle_year int not null,
  department_id uuid references public.departments(id),
  generated_data jsonb not null,
  generated_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 14. TRIGGERS
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_institution_settings_updated_at before update on public.institution_settings
  for each row execute function public.set_updated_at();

create trigger trg_students_updated_at before update on public.students
  for each row execute function public.set_updated_at();

create or replace function public.sync_student_lock_state()
returns trigger language plpgsql as $$
declare
  v_best_tier_id uuid;
  v_best_offer_id uuid;
  v_is_locked boolean;
begin
  select o.tier_id, o.id into v_best_tier_id, v_best_offer_id
  from public.offers o
  join public.tiers t on t.id = o.tier_id
  where o.student_id = new.student_id and o.status = 'accepted'
  order by t.rank desc
  limit 1;

  v_is_locked := v_best_tier_id is not null;

  insert into public.student_lock_state (student_id, current_best_tier_id, current_best_offer_id, is_locked, updated_at)
  values (new.student_id, v_best_tier_id, v_best_offer_id, v_is_locked, now())
  on conflict (student_id) do update
    set current_best_tier_id = excluded.current_best_tier_id,
        current_best_offer_id = excluded.current_best_offer_id,
        is_locked = excluded.is_locked,
        updated_at = now();

  return new;
end;
$$;

create trigger trg_offers_sync_lock_state
  after insert or update of status on public.offers
  for each row execute function public.sync_student_lock_state();

create or replace function public.sync_debarment_cache()
returns trigger language plpgsql as $$
begin
  update public.students
  set is_debarred_cache = exists (
    select 1 from public.debarments d
    where d.student_id = coalesce(new.student_id, old.student_id)
      and d.scope = 'global'
      and (d.expires_at is null or d.expires_at > now())
  )
  where id = coalesce(new.student_id, old.student_id);
  return coalesce(new, old);
end;
$$;

create trigger trg_debarments_sync_cache
  after insert or update or delete on public.debarments
  for each row execute function public.sync_debarment_cache();

-- =====================================================================
-- 15. ROW LEVEL SECURITY
-- =====================================================================
-- All RLS here is purely role-based — there is no tenant dimension to
-- check, because the database itself is the tenant. This makes every
-- policy shorter and removes an entire class of "did I forget the
-- tenant_id filter" bugs that the shared-DB design was exposed to.

alter table public.institution_settings enable row level security;
alter table public.memberships enable row level security;
alter table public.departments enable row level security;
alter table public.programs enable row level security;
alter table public.batches enable row level security;
alter table public.tiers enable row level security;
alter table public.students enable row level security;
alter table public.student_academic_history enable row level security;
alter table public.student_documents enable row level security;
alter table public.companies enable row level security;
alter table public.company_recruiters enable row level security;
alter table public.policies enable row level security;
alter table public.policy_templates enable row level security;
alter table public.drives enable row level security;
alter table public.job_profiles enable row level security;
alter table public.rounds enable row level security;
alter table public.applications enable row level security;
alter table public.application_round_results enable row level security;
alter table public.offers enable row level security;
alter table public.student_lock_state enable row level security;
alter table public.debarments enable row level security;
alter table public.policy_overrides enable row level security;
alter table public.audit_events enable row level security;
alter table public.nirf_field_mappings enable row level security;
alter table public.nirf_report_snapshots enable row level security;

-- ---- institution_settings: everyone can read (branding etc. is used
-- ---- across all fronts), only tpc_super_admin can edit ----
create policy institution_settings_select on public.institution_settings
  for select using (true);
create policy institution_settings_admin_write on public.institution_settings
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- ---- memberships: a user sees their own; super admins manage all ----
create policy memberships_self_select on public.memberships
  for select using (user_id = auth.uid());
create policy memberships_admin_manage on public.memberships
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- ---- departments / programs / batches / tiers: readable by any
-- ---- authenticated member of the college, write restricted to admins ----
create policy departments_select on public.departments
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student','company_recruiter']));
create policy departments_admin_write on public.departments
  for all using (has_role(array['tpc_super_admin','platform_admin']));

create policy programs_select on public.programs
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student','company_recruiter']));
create policy programs_admin_write on public.programs
  for all using (has_role(array['tpc_super_admin','platform_admin']));

create policy batches_select on public.batches
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student','company_recruiter']));
create policy batches_admin_write on public.batches
  for all using (has_role(array['tpc_super_admin','platform_admin']));

create policy tiers_select on public.tiers
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student','company_recruiter']));
create policy tiers_admin_write on public.tiers
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- ---- students: admins scoped by department, a student sees only
-- ---- their own row, recruiters see none directly (only via applications) ----
create policy students_admin_select on public.students
  for select using (has_department_access(department_id));
create policy students_self_select on public.students
  for select using (user_id = auth.uid());
create policy students_admin_write on public.students
  for insert with check (has_department_access(department_id));
create policy students_admin_update on public.students
  for update using (has_department_access(department_id));
create policy students_self_update on public.students
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());   -- app layer should further restrict which columns a student may touch

create policy student_academic_history_select on public.student_academic_history
  for select using (
    exists (select 1 from public.students s where s.id = student_id and has_department_access(s.department_id))
  );
create policy student_academic_history_admin_write on public.student_academic_history
  for insert with check (
    exists (select 1 from public.students s where s.id = student_id and has_department_access(s.department_id))
  );

create policy student_documents_admin_select on public.student_documents
  for select using (has_department_access((select department_id from public.students where id = student_id)));
create policy student_documents_self_select on public.student_documents
  for select using (student_id in (select id from public.students where user_id = auth.uid()));
create policy student_documents_self_insert on public.student_documents
  for insert with check (student_id in (select id from public.students where user_id = auth.uid()));
create policy student_documents_admin_update on public.student_documents
  for update using (has_department_access((select department_id from public.students where id = student_id)));

-- ---- companies / recruiters ----
create policy companies_college_select on public.companies
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student']));
create policy companies_own_select on public.companies
  for select using (is_company_recruiter_for(id));
create policy companies_admin_write on public.companies
  for all using (has_role(array['tpc_super_admin','platform_admin']));

create policy company_recruiters_self_select on public.company_recruiters
  for select using (user_id = auth.uid());
create policy company_recruiters_admin_select on public.company_recruiters
  for select using (has_role(array['tpc_super_admin','platform_admin']));

-- ---- policy engine: strictly admin-authored; everyone can read active
-- ---- policies (needed to explain reasons on the student dashboard) ----
create policy policies_select on public.policies
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student','company_recruiter']));
create policy policies_admin_write on public.policies
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- policy_templates: readable by tenant admins for the Policy Builder's
-- "start from a template" flow; NOT writable by any authenticated role.
-- New/updated templates arrive only via migration-time seeding using
-- the service-role connection, which bypasses RLS entirely.
create policy policy_templates_select on public.policy_templates
  for select using (has_role(array['tpc_super_admin','dept_coordinator','platform_admin']));

-- ---- drives / job profiles / rounds ----
create policy drives_college_select on public.drives
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student']));
create policy drives_recruiter_select on public.drives
  for select using (is_company_recruiter_for(company_id));
create policy drives_admin_write on public.drives
  for all using (has_role(array['tpc_super_admin','platform_admin']));
create policy drives_recruiter_insert on public.drives
  for insert with check (is_company_recruiter_for(company_id));   -- restrict initial status in app layer

create policy job_profiles_college_select on public.job_profiles
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student']));
create policy job_profiles_recruiter_select on public.job_profiles
  for select using (
    exists (select 1 from public.drives d where d.id = drive_id and is_company_recruiter_for(d.company_id))
  );
create policy job_profiles_admin_write on public.job_profiles
  for all using (has_role(array['tpc_super_admin','platform_admin']));

create policy rounds_college_select on public.rounds
  for select using (has_role(array[
    'platform_admin','tpc_super_admin','dept_coordinator','approver','auditor','student']));
create policy rounds_recruiter_select on public.rounds
  for select using (
    exists (
      select 1 from public.job_profiles jp join public.drives d on d.id = jp.drive_id
      where jp.id = job_profile_id and is_company_recruiter_for(d.company_id)
    )
  );
create policy rounds_admin_write on public.rounds
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- ---- applications ----
create policy applications_self_select on public.applications
  for select using (student_id in (select id from public.students where user_id = auth.uid()));
create policy applications_self_insert on public.applications
  for insert with check (student_id in (select id from public.students where user_id = auth.uid()));
create policy applications_admin_select on public.applications
  for select using (has_role(array['platform_admin','tpc_super_admin','dept_coordinator','approver','auditor']));
create policy applications_recruiter_select on public.applications
  for select using (
    exists (
      select 1 from public.job_profiles jp join public.drives d on d.id = jp.drive_id
      where jp.id = job_profile_id and is_company_recruiter_for(d.company_id)
    )
  );
create policy applications_admin_update on public.applications
  for update using (has_role(array['tpc_super_admin','dept_coordinator','platform_admin']));

create policy round_results_admin_select on public.application_round_results
  for select using (has_role(array['platform_admin','tpc_super_admin','dept_coordinator','approver','auditor']));
create policy round_results_self_select on public.application_round_results
  for select using (
    exists (
      select 1 from public.applications a join public.students s on s.id = a.student_id
      where a.id = application_id and s.user_id = auth.uid()
    )
  );
create policy round_results_recruiter_write on public.application_round_results
  for all using (
    exists (
      select 1 from public.applications a
      join public.job_profiles jp on jp.id = a.job_profile_id
      join public.drives d on d.id = jp.drive_id
      where a.id = application_id and is_company_recruiter_for(d.company_id)
    )
  );

-- ---- offers ----
create policy offers_self_select on public.offers
  for select using (student_id in (select id from public.students where user_id = auth.uid()));
create policy offers_self_update on public.offers   -- accept / decline
  for update using (student_id in (select id from public.students where user_id = auth.uid()))
  with check (student_id in (select id from public.students where user_id = auth.uid()));
create policy offers_admin_select on public.offers
  for select using (has_role(array['platform_admin','tpc_super_admin','dept_coordinator','approver','auditor']));
create policy offers_recruiter_manage on public.offers
  for all using (
    exists (
      select 1 from public.applications a
      join public.job_profiles jp on jp.id = a.job_profile_id
      join public.drives d on d.id = jp.drive_id
      where a.id = application_id and is_company_recruiter_for(d.company_id)
    )
  );

create policy lock_state_self_select on public.student_lock_state
  for select using (student_id in (select id from public.students where user_id = auth.uid()));
create policy lock_state_admin_select on public.student_lock_state
  for select using (has_role(array['platform_admin','tpc_super_admin','dept_coordinator','approver','auditor']));

-- ---- debarments ----
create policy debarments_admin_all on public.debarments
  for all using (has_role(array['tpc_super_admin','dept_coordinator','platform_admin']));
create policy debarments_self_select on public.debarments
  for select using (student_id in (select id from public.students where user_id = auth.uid()));

-- ---- policy overrides ----
create policy overrides_self_select on public.policy_overrides
  for select using (
    student_id in (select id from public.students where user_id = auth.uid())
    or requested_by = auth.uid()
  );
create policy overrides_self_insert on public.policy_overrides
  for insert with check (requested_by = auth.uid());
create policy overrides_approver_select on public.policy_overrides
  for select using (has_role(array['approver','tpc_super_admin','platform_admin']));
create policy overrides_approver_decide on public.policy_overrides
  for update using (has_role(array['approver','tpc_super_admin','platform_admin']));

-- ---- audit log: readable by admins/auditors; no insert policy for
-- ---- any authenticated role on purpose — writes happen via your
-- ---- backend's service-role connection so nobody can forge an entry ----
create policy audit_events_admin_select on public.audit_events
  for select using (has_role(array['platform_admin','tpc_super_admin','approver','auditor']));

-- ---- NIRF module: field mappings are migration-seeded and read-only
-- ---- to app roles (same rationale as policy_templates above) ----
create policy nirf_mappings_select on public.nirf_field_mappings
  for select using (has_role(array['tpc_super_admin','platform_admin']));

create policy nirf_snapshots_admin on public.nirf_report_snapshots
  for all using (has_role(array['tpc_super_admin','platform_admin']));

-- =====================================================================
-- End of schema.
--
-- Provisioning checklist for a new college instance:
--   1. Run this full migration file against a fresh Postgres/Supabase project.
--   2. Run the seed migration: default policy_templates (PRD §5.8 ladder
--      patterns) + current-cycle nirf_field_mappings, both idempotent
--      via `on conflict (...) do nothing/update`.
--   3. Insert the single institution_settings row.
--   4. Create the first tpc_super_admin membership manually (chicken-
--      and-egg: nobody can grant roles until one exists).
--   5. Record {college, instance_url, schema_version} in your external
--      control-plane registry — not in this database.
-- =====================================================================
