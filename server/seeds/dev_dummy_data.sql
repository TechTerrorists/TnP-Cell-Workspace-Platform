-- =====================================================================
-- PlacementOS — DUMMY DATA: drives, applications, offers
--
-- ⚠️ Run AFTER dev_seed.sql. Idempotent where possible.
-- Password for all users: Password123!
-- =====================================================================

-- No transaction wrapper: each section commits independently so a
-- failure in drives/applications doesn't roll back auth user creation.

-- ---------------------------------------------------------------------
-- 1. Additional Batches (ECE + IT for 2026)
-- ---------------------------------------------------------------------

insert into public.batches (program_id, department_id, graduation_year, label, season)
select p.id, p.department_id, 2026, d.code || ' 2026', '2026-27'
from public.programs p
join public.departments d on d.id = p.department_id
where d.code in ('ECE', 'IT') and p.code = 'BTECH'
  and not exists (
    select 1 from public.batches b
    where b.program_id = p.id and b.graduation_year = 2026
  );

-- ---------------------------------------------------------------------
-- 2. Additional Students (12 students across CSE/ECE/IT, varied CGPA)
-- ---------------------------------------------------------------------

-- Helper: create auth user + identity + membership + student profile
create or replace function public.dev_add_student(
  p_email text,
  p_password text,
  p_roll text,
  p_name text,
  p_dept text,
  p_cgpa numeric,
  p_backlogs int,
  p_attendance numeric
) returns void
language plpgsql
as $$
declare
  v_user_id uuid;
  v_student_id uuid;
  v_batch_id uuid;
  v_dept_id uuid;
begin
  -- Create auth user
  v_user_id := public.dev_ensure_auth_user(p_email, p_password);

  -- Get dept + batch
  select d.id, b.id into v_dept_id, v_batch_id
  from public.departments d
  join public.batches b on b.department_id = d.id
  where d.code = p_dept and b.graduation_year = 2026
  limit 1;

  -- Membership
  insert into public.memberships (user_id, role)
  values (v_user_id, 'student')
  on conflict do nothing;

  -- Student profile (skip if exists)
  insert into public.students (
    user_id, batch_id, department_id,
    roll_number, full_name, email, phone,
    gender, reservation_category,
    cgpa, active_backlog_count, attendance_percent
  )
  values (
    v_user_id, v_batch_id, v_dept_id,
    p_roll, p_name, lower(p_email),
    '+91' || (9000000000 + (random() * 999999999)::int)::text,
    case when random() > 0.5 then 'male' else 'female' end,
    case when random() > 0.7 then 'OBC' when random() > 0.5 then 'General' else 'SC' end,
    p_cgpa, p_backlogs, p_attendance
  )
  on conflict (roll_number) do nothing;
end $$;

-- CSE students
select public.dev_add_student('ankit.verma@std.ggsipu.ac.in',    'Password123!', 'CS2026002', 'Ankit Verma',      'CSE', 8.85, 0, 88.50);
select public.dev_add_student('deepa.nair@std.ggsipu.ac.in',     'Password123!', 'CS2026003', 'Deepa Nair',       'CSE', 7.90, 0, 91.20);
select public.dev_add_student('rahul.gupta@std.ggsipu.ac.in',    'Password123!', 'CS2026004', 'Rahul Gupta',      'CSE', 6.50, 2, 72.00);
select public.dev_add_student('meera.singh@std.ggsipu.ac.in',    'Password123!', 'CS2026005', 'Meera Singh',      'CSE', 9.10, 0, 95.00);
select public.dev_add_student('arjun.patel@std.ggsipu.ac.in',    'Password123!', 'CS2026006', 'Arjun Patel',      'CSE', 7.20, 1, 80.30);

-- ECE students
select public.dev_add_student('sneha.reddy@std.ggsipu.ac.in',    'Password123!', 'EC2026001', 'Sneha Reddy',      'ECE', 8.40, 0, 89.00);
select public.dev_add_student('varun.kumar@std.ggsipu.ac.in',    'Password123!', 'EC2026002', 'Varun Kumar',      'ECE', 6.80, 3, 68.50);
select public.dev_add_student('priyanka.joshi@std.ggsipu.ac.in', 'Password123!', 'EC2026003', 'Priyanka Joshi',   'ECE', 8.95, 0, 93.00);

-- IT students
select public.dev_add_student('nikhil.sinha@std.ggsipu.ac.in',   'Password123!', 'IT2026001', 'Nikhil Sinha',     'IT',  7.50, 1, 78.00);
select public.dev_add_student('kavita.iyer@std.ggsipu.ac.in',    'Password123!', 'IT2026002', 'Kavita Iyer',      'IT',  9.30, 0, 96.50);
select public.dev_add_student('rohan.mishra@std.ggsipu.ac.in',   'Password123!', 'IT2026003', 'Rohan Mishra',     'IT',  5.80, 4, 60.00);

-- Drop helper
drop function public.dev_add_student;

-- ---------------------------------------------------------------------
-- 3. Additional Companies + Recruiters
-- ---------------------------------------------------------------------

-- Company 2: TechNova
insert into public.companies (name, website, verification_status)
select 'TechNova Solutions', 'https://technova.example.com', 'verified'
where not exists (select 1 from public.companies where name = 'TechNova Solutions');

select public.dev_ensure_auth_user('recruiter@technova.com', 'Password123!', '22222222-2222-4222-8222-000000000001');

insert into public.company_recruiters (company_id, user_id, full_name, email)
select c.id, u.id, 'Recruiter TechNova', lower(u.email)
from public.companies c, auth.users u
where c.name = 'TechNova Solutions'
  and lower(u.email) = 'recruiter@technova.com'
  and not exists (
    select 1 from public.company_recruiters cr
    where cr.company_id = c.id and cr.user_id = u.id
  );

-- Company 3: GlobalEdge
insert into public.companies (name, website, verification_status)
select 'GlobalEdge Inc.', 'https://globaledge.example.com', 'verified'
where not exists (select 1 from public.companies where name = 'GlobalEdge Inc.');

select public.dev_ensure_auth_user('recruiter@globaledge.com', 'Password123!', '22222222-2222-4222-8222-000000000002');

insert into public.company_recruiters (company_id, user_id, full_name, email)
select c.id, u.id, 'Recruiter GlobalEdge', lower(u.email)
from public.companies c, auth.users u
where c.name = 'GlobalEdge Inc.'
  and lower(u.email) = 'recruiter@globaledge.com'
  and not exists (
    select 1 from public.company_recruiters cr
    where cr.company_id = c.id and cr.user_id = u.id
  );

-- ---------------------------------------------------------------------
-- 4. Drives + Job Profiles
-- ---------------------------------------------------------------------

-- Get tier IDs
do $$
declare
  v_mass uuid;
  v_core uuid;
  v_dream uuid;
  v_super uuid;
  v_tc_id uuid;
  v_tn_id uuid;
  v_ge_id uuid;
  v_drive1 uuid;
  v_drive2 uuid;
  v_drive3 uuid;
  v_jp1 uuid;
  v_jp2 uuid;
  v_jp3 uuid;
  v_student_ids uuid[];
  v_sid uuid;
begin
  select id into v_mass from public.tiers where code = 'mass';
  select id into v_core from public.tiers where code = 'core';
  select id into v_dream from public.tiers where code = 'dream';
  select id into v_super from public.tiers where code = 'super_dream';

  select id into v_tc_id from public.companies where name = 'TestCorp';
  select id into v_tn_id from public.companies where name = 'TechNova Solutions';
  select id into v_ge_id from public.companies where name = 'GlobalEdge Inc.';

  -- Drive 1: TestCorp — Mass hiring (published)
  insert into public.drives (company_id, season, title, status, published_at)
  select v_tc_id, '2026-27', 'TestCorp Campus Drive 2026', 'published', now() - interval '7 days'
  where not exists (select 1 from public.drives where title = 'TestCorp Campus Drive 2026')
  returning id into v_drive1;

  if v_drive1 is null then
    select id into v_drive1 from public.drives where title = 'TestCorp Campus Drive 2026';
  end if;

  insert into public.job_profiles (drive_id, tier_id, title, ctc_amount, eligibility_policy_snapshot, eligibility_policy_version)
  select v_drive1, v_mass, 'Software Engineer', 450000,
         '{"policies":[{"rule_id":"seed_wildcard","condition":{"field":"cgpa","op":"gte","value":0},"action":"allow","source":"tpc_policy","reason_code":"WILDCARD_ALLOW"}]}'::jsonb,
         'seed-v1'
  where not exists (select 1 from public.job_profiles where drive_id = v_drive1 and title = 'Software Engineer')
  returning id into v_jp1;

  if v_jp1 is null then
    select id into v_jp1 from public.job_profiles where drive_id = v_drive1 and title = 'Software Engineer';
  end if;

  -- Drive 2: TechNova — Dream company (published)
  insert into public.drives (company_id, season, title, status, published_at)
  select v_tn_id, '2026-27', 'TechNova Solutions — Product Engineer', 'published', now() - interval '3 days'
  where not exists (select 1 from public.drives where title = 'TechNova Solutions — Product Engineer')
  returning id into v_drive2;

  if v_drive2 is null then
    select id into v_drive2 from public.drives where title = 'TechNova Solutions — Product Engineer';
  end if;

  insert into public.job_profiles (drive_id, tier_id, title, ctc_amount, eligibility_policy_snapshot, eligibility_policy_version)
  select v_drive2, v_dream, 'Product Engineer', 1200000,
         '{"policies":[{"rule_id":"seed_wildcard","condition":{"field":"cgpa","op":"gte","value":0},"action":"allow","source":"tpc_policy","reason_code":"WILDCARD_ALLOW"}]}'::jsonb,
         'seed-v1'
  where not exists (select 1 from public.job_profiles where drive_id = v_drive2 and title = 'Product Engineer')
  returning id into v_jp2;

  if v_jp2 is null then
    select id into v_jp2 from public.job_profiles where drive_id = v_drive2 and title = 'Product Engineer';
  end if;

  -- Drive 3: GlobalEdge — Super Dream (published)
  insert into public.drives (company_id, season, title, status, published_at)
  select v_ge_id, '2026-27', 'GlobalEdge — Senior Developer Role', 'published', now() - interval '1 day'
  where not exists (select 1 from public.drives where title = 'GlobalEdge — Senior Developer Role')
  returning id into v_drive3;

  if v_drive3 is null then
    select id into v_drive3 from public.drives where title = 'GlobalEdge — Senior Developer Role';
  end if;

  insert into public.job_profiles (drive_id, tier_id, title, ctc_amount, eligibility_policy_snapshot, eligibility_policy_version)
  select v_drive3, v_super, 'Senior Software Developer', 2500000,
         '{"policies":[{"rule_id":"seed_wildcard","condition":{"field":"cgpa","op":"gte","value":0},"action":"allow","source":"tpc_policy","reason_code":"WILDCARD_ALLOW"}]}'::jsonb,
         'seed-v1'
  where not exists (select 1 from public.job_profiles where drive_id = v_drive3 and title = 'Senior Software Developer')
  returning id into v_jp3;

  if v_jp3 is null then
    select id into v_jp3 from public.job_profiles where drive_id = v_drive3 and title = 'Senior Software Developer';
  end if;

  -- ---------------------------------------------------------------------
  -- 5. Applications (students apply to various drives)
  -- ---------------------------------------------------------------------

  select array_agg(s.id) into v_student_ids from public.students s;

  -- Apply all students to Drive 1 (mass hiring)
  foreach v_sid in array v_student_ids loop
    insert into public.applications (student_id, job_profile_id, status, eligibility_evaluation)
    values (v_sid, v_jp1, 'applied', '{"result":"eligible","reasons":[]}'::jsonb)
    on conflict do nothing;
  end loop;

  -- Apply top CSE students to Drive 2 (dream)
  for v_sid in
    select s.id from public.students s
    join public.departments d on d.id = s.department_id
    where d.code = 'CSE' and s.cgpa >= 8.0
  loop
    insert into public.applications (student_id, job_profile_id, status, eligibility_evaluation)
    values (v_sid, v_jp2, 'applied', '{"result":"eligible","reasons":[]}'::jsonb)
    on conflict do nothing;
  end loop;

  -- Apply best students to Drive 3 (super dream)
  for v_sid in
    select s.id from public.students s
    where s.cgpa >= 8.5 and s.active_backlog_count = 0
  loop
    insert into public.applications (student_id, job_profile_id, status, eligibility_evaluation)
    values (v_sid, v_jp3, 'applied', '{"result":"eligible","reasons":[]}'::jsonb)
    on conflict do nothing;
  end loop;

  -- ---------------------------------------------------------------------
  -- 6. Shortlist some students for Drive 1
  -- ---------------------------------------------------------------------

  update public.applications set status = 'shortlisted'
  where job_profile_id = v_jp1
    and student_id in (
      select s.id from public.students s
      where s.cgpa >= 7.5
    );

  -- Shortlist top students for Drive 2
  update public.applications set status = 'shortlisted'
  where job_profile_id = v_jp2;

  -- Reject a few from Drive 1
  update public.applications set status = 'rejected'
  where job_profile_id = v_jp1
    and student_id in (
      select s.id from public.students s
      where s.cgpa < 6.5
    );

  -- ---------------------------------------------------------------------
  -- 7. Extend offers to some shortlisted students
  -- ---------------------------------------------------------------------

  -- Offer from Drive 1 (mass) to students with CGPA >= 8.0
  insert into public.offers (application_id, student_id, tier_id, ctc_amount, offer_type, status)
  select a.id, a.student_id,
         (select tier_id from public.job_profiles where id = v_jp1),
         450000, 'regular',
         case when random() > 0.3 then 'extended' else 'accepted' end
  from public.applications a
  join public.students s on s.id = a.student_id
  where a.job_profile_id = v_jp1
    and a.status = 'shortlisted'
    and s.cgpa >= 8.0
    and not exists (select 1 from public.offers where application_id = a.id);

  update public.applications set status = 'offered'
  where job_profile_id = v_jp1 and status = 'shortlisted'
    and student_id in (
      select s.id from public.students s where s.cgpa >= 8.0
    );

  -- Offer from Drive 2 (dream) to top CSE students
  insert into public.offers (application_id, student_id, tier_id, ctc_amount, offer_type, status)
  select a.id, a.student_id,
         (select tier_id from public.job_profiles where id = v_jp2),
         1200000, 'regular', 'extended'
  from public.applications a
  where a.job_profile_id = v_jp2
    and a.status = 'shortlisted'
    and not exists (select 1 from public.offers where application_id = a.id);

  update public.applications set status = 'offered'
  where job_profile_id = v_jp2 and status = 'shortlisted';

exception when others then
  raise notice 'Error in drives/applications block: %', sqlerrm;
end $$;

-- ---------------------------------------------------------------------
-- 8. Verify
-- ---------------------------------------------------------------------

select '--- Students ---' as section;
select roll_number, full_name, cgpa, active_backlog_count from public.students order by roll_number;

select '--- Drives ---' as section;
select d.title, d.status, c.name as company,
       (select count(*) from public.applications a where a.job_profile_id in
         (select jp.id from public.job_profiles jp where jp.drive_id = d.id)) as applicants
from public.drives d
join public.companies c on c.id = d.company_id
order by d.created_at;

select '--- Offers ---' as section;
select s.full_name, c.name as company, jp.title, o.ctc_amount, o.status
from public.offers o
join public.students s on s.id = o.student_id
join public.applications a on a.id = o.application_id
join public.job_profiles jp on jp.id = a.job_profile_id
join public.drives d on d.id = jp.drive_id
join public.companies c on c.id = d.company_id
order by s.full_name;
