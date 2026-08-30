-- =====================================================================
-- CLEANUP: Run this BEFORE dev_dummy_data.sql if you already ran it once
-- Removes partially-created students (keeps Priya + TestCorp recruiter)
-- =====================================================================

-- 1. App layer (respect FK order)
delete from public.student_lock_state;
delete from public.offers;
delete from public.applications;
delete from public.job_profiles;
delete from public.drives where title in (
  'TestCorp Campus Drive 2026',
  'TechNova Solutions — Product Engineer',
  'GlobalEdge — Senior Developer Role'
);

-- 2. Student profiles + memberships for non-Priya students
delete from public.students where roll_number != 'CS2026001';
delete from public.memberships where user_id not in (
  select id from auth.users where lower(email) in (
    'priya.sharma@std.ggsipu.ac.in', 'recruiter@testcorp.com',
    'platform-admin@ipu.ac.in', 'superadmin@ipu.ac.in',
    'coordinator@ipu.ac.in', 'approver@ipu.ac.in', 'auditor@ipu.ac.in'
  )
);

-- 3. Auth layer (identities before users)
delete from auth.identities where user_id in (
  select id from auth.users where lower(email) in (
    'ankit.verma@std.ggsipu.ac.in', 'deepa.nair@std.ggsipu.ac.in',
    'rahul.gupta@std.ggsipu.ac.in', 'meera.singh@std.ggsipu.ac.in',
    'arjun.patel@std.ggsipu.ac.in', 'sneha.reddy@std.ggsipu.ac.in',
    'varun.kumar@std.ggsipu.ac.in', 'priyanka.joshi@std.ggsipu.ac.in',
    'nikhil.sinha@std.ggsipu.ac.in', 'kavita.iyer@std.ggsipu.ac.in',
    'rohan.mishra@std.ggsipu.ac.in',
    'recruiter@technova.com', 'recruiter@globaledge.com'
  )
);
delete from auth.users where lower(email) in (
  'ankit.verma@std.ggsipu.ac.in', 'deepa.nair@std.ggsipu.ac.in',
  'rahul.gupta@std.ggsipu.ac.in', 'meera.singh@std.ggsipu.ac.in',
  'arjun.patel@std.ggsipu.ac.in', 'sneha.reddy@std.ggsipu.ac.in',
  'varun.kumar@std.ggsipu.ac.in', 'priyanka.joshi@std.ggsipu.ac.in',
  'nikhil.sinha@std.ggsipu.ac.in', 'kavita.iyer@std.ggsipu.ac.in',
  'rohan.mishra@std.ggsipu.ac.in',
  'recruiter@technova.com', 'recruiter@globaledge.com'
);

-- 4. Companies + recruiters
delete from public.company_recruiters where user_id in (
  select id from auth.users where lower(email) in (
    'recruiter@technova.com', 'recruiter@globaledge.com'
  )
);
delete from public.companies where name in ('TechNova Solutions', 'GlobalEdge Inc.');

-- 5. ECE/IT batches
delete from public.batches where department_id in (
  select id from public.departments where code in ('ECE', 'IT')
);
