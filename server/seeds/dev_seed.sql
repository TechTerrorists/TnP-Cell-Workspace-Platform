-- =====================================================================
-- PlacementOS — DEV SEED: one test user per role
--
-- ⚠️ DEV ONLY — never run against a real college instance.
-- Run AFTER server/migrations/migration001.sql.
--
-- Creates 7 accounts, all with password:  Password123!
--   platform-admin@ipu.ac.in      → platform_admin
--   superadmin@ipu.ac.in          → tpc_super_admin
--   coordinator@ipu.ac.in         → dept_coordinator (CSE only)
--   approver@ipu.ac.in            → approver
--   auditor@ipu.ac.in             → auditor
--   priya@student...              → student (linked student profile)
--   recruiter@testcorp.com        → company_recruiter (linked TestCorp)
-- Idempotent: safe to re-run.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Cleanup: remove broken identity rows left by earlier failed runs
-- ---------------------------------------------------------------------

delete from auth.identities where provider = 'email' and provider_id = 'email';

-- ---------------------------------------------------------------------
-- 1. Reference data (idempotent)
-- ---------------------------------------------------------------------

insert into public.departments (code, name) values
  ('CSE', 'Computer Science & Engineering'),
  ('ECE', 'Electronics & Communication Engineering'),
  ('IT',  'Information Technology')
on conflict (code) do nothing;

insert into public.programs (department_id, code, name, duration_years)
select d.id, 'BTECH', 'Bachelor of Technology', 4
from public.departments d
where d.code in ('CSE', 'ECE', 'IT')
  and not exists (
    select 1 from public.programs p
    where p.department_id = d.id and p.code = 'BTECH'
  );

insert into public.batches (program_id, department_id, graduation_year, label, season)
select p.id, p.department_id, 2026, d.code || ' 2026', '2026-27'
from public.programs p
join public.departments d on d.id = p.department_id
where d.code = 'CSE' and p.code = 'BTECH'
  and not exists (
    select 1 from public.batches b
    where b.program_id = p.id and b.graduation_year = 2026
  );

insert into public.tiers (code, label, rank) values
  ('mass', 'Mass', 1),
  ('core', 'Core', 2),
  ('dream', 'Dream', 3),
  ('super_dream', 'Super Dream', 4)
on conflict (code) do nothing;

-- ---------------------------------------------------------------------
-- 2. Helper: create-or-update an auth.users entry (dev convenience)
-- ---------------------------------------------------------------------

create or replace function public.dev_ensure_auth_user(
  p_email text,
  p_password text,
  p_user_id uuid default null
) returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  select id into v_id
  from auth.users
  where (p_user_id is not null and id = p_user_id)
     or lower(email) = lower(p_email)
  limit 1;

  if v_id is not null then
    update auth.users
    set encrypted_password = crypt(p_password, gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
    where id = v_id;

    -- Heal missing identity rows from partial runs
    insert into auth.identities (
      user_id, provider_id, identity_data,
      last_sign_in_at, created_at, updated_at, provider, id
    )
    select
      v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', lower(p_email), 'email_verified', true),
      now(), now(), now(), 'email', gen_random_uuid()
    where not exists (
      select 1 from auth.identities
      where user_id = v_id and provider = 'email'
    );

    return v_id;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change,
    email_change_token_new, email_change_token_current,
    phone_change_token, reauthentication_token,
    created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000',
    coalesce(p_user_id, gen_random_uuid()),
    'authenticated', 'authenticated',
    lower(p_email),
    crypt(p_password, gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    -- GoTrue errors on NULLs here ("Database error querying schema");
    -- it stores empty strings for these columns on email signups.
    '', '', '', '', '', '',
    now(), now()
  ) returning id into v_id;

  insert into auth.identities (
    user_id, provider_id, identity_data,
    last_sign_in_at, created_at, updated_at, provider, id
  ) values (
    v_id,
    v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', lower(p_email), 'email_verified', true),
    now(), now(), now(), 'email', gen_random_uuid()
  );

  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 3. Create the seven test users (fixed ids for determinism)
-- ---------------------------------------------------------------------

select public.dev_ensure_auth_user('platform-admin@ipu.ac.in', 'Password123!', '11111111-1111-4111-8111-000000000001');
select public.dev_ensure_auth_user('superadmin@ipu.ac.in',     'Password123!', '11111111-1111-4111-8111-000000000002');
select public.dev_ensure_auth_user('coordinator@ipu.ac.in',    'Password123!', '11111111-1111-4111-8111-000000000003');
select public.dev_ensure_auth_user('approver@ipu.ac.in',       'Password123!', '11111111-1111-4111-8111-000000000004');
select public.dev_ensure_auth_user('auditor@ipu.ac.in',        'Password123!', '11111111-1111-4111-8111-000000000005');
select public.dev_ensure_auth_user('priya.sharma@std.ggsipu.ac.in', 'Password123!', '11111111-1111-4111-8111-000000000006');
select public.dev_ensure_auth_user('recruiter@testcorp.com',   'Password123!', '11111111-1111-4111-8111-000000000007');

-- ---------------------------------------------------------------------
-- 4. Memberships (NULL department needs IS NOT DISTINCT FROM guard —
--    Postgres unique constraints ignore NULLs)
-- ---------------------------------------------------------------------

do $$
declare
  r record;
  v_user_id uuid;
  v_cse_dept uuid;
begin
  select id into v_cse_dept from public.departments where code = 'CSE';

  for r in
    select * from (values
      ('platform-admin@ipu.ac.in',           'platform_admin',     null::uuid),
      ('superadmin@ipu.ac.in',               'tpc_super_admin',    null::uuid),
      ('coordinator@ipu.ac.in',              'dept_coordinator',   v_cse_dept),
      ('approver@ipu.ac.in',                 'approver',           null::uuid),
      ('auditor@ipu.ac.in',                  'auditor',            null::uuid),
      ('priya.sharma@std.ggsipu.ac.in',      'student',            null::uuid),
      ('recruiter@testcorp.com',             'company_recruiter',  null::uuid)
    ) as t(email, role, dept_id)
  loop
    select id into v_user_id from auth.users where lower(email) = r.email;

    insert into public.memberships (user_id, role, department_id)
    values (v_user_id, r.role, r.dept_id)
    on conflict do nothing;

    -- belt-and-braces for the NULL-department case (unique index skips NULLs)
    if r.dept_id is null then
      delete from public.memberships m
      where m.user_id = v_user_id
        and m.role = r.role
        and m.department_id is null
        and ctid not in (
          select min(ctid) from public.memberships mm
          where mm.user_id = v_user_id and mm.role = r.role and mm.department_id is null
        );
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5. Student profile (links the student user to academic records)
-- ---------------------------------------------------------------------

insert into public.students (
  user_id, batch_id, department_id,
  roll_number, full_name, email, phone,
  cgpa, active_backlog_count, attendance_percent
)
select
  u.id, b.id, b.department_id,
  'CS2026001', 'Priya Sharma', lower(u.email), '+919876543210',
  8.20, 0, 92.50
from auth.users u
cross join (
  select b.id, b.department_id from public.batches b
  join public.departments d on d.id = b.department_id
  where d.code = 'CSE' and b.graduation_year = 2026
) b
where lower(u.email) = 'priya.sharma@std.ggsipu.ac.in'
  and not exists (select 1 from public.students s where s.roll_number = 'CS2026001');

-- ---------------------------------------------------------------------
-- 6. Company + recruiter link
-- ---------------------------------------------------------------------

insert into public.companies (name, website, verification_status)
select 'TestCorp', 'https://testcorp.example.com', 'verified'
where not exists (select 1 from public.companies where name = 'TestCorp');

insert into public.company_recruiters (company_id, user_id, full_name, email)
select c.id, u.id, 'Rahul Recruiter', lower(u.email)
from public.companies c, auth.users u
where c.name = 'TestCorp'
  and lower(u.email) = 'recruiter@testcorp.com'
  and not exists (
    select 1 from public.company_recruiters cr
    where cr.company_id = c.id and cr.user_id = u.id
  );

commit;

-- ---------------------------------------------------------------------
-- 7. Summary — verify what was created
-- ---------------------------------------------------------------------

select
  u.email,
  string_agg(m.role, ', ')                          as roles,
  count(i.id) filter (where i.provider = 'email')   as email_identity_ok
from auth.users u
left join public.memberships m on m.user_id = u.id
left join auth.identities i on i.user_id = u.id
where u.email in (
  'platform-admin@ipu.ac.in', 'superadmin@ipu.ac.in', 'coordinator@ipu.ac.in',
  'approver@ipu.ac.in', 'auditor@ipu.ac.in',
  'priya.sharma@std.ggsipu.ac.in', 'recruiter@testcorp.com'
)
group by u.email
order by u.email;
