-- TnP Platform Database Schema
-- Run this in the Supabase SQL Editor

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('admin', 'tnp_officer', 'viewer');
CREATE TYPE drive_status AS ENUM (
  'draft', 'registration_open', 'pre_placement_talk',
  'interviews', 'result_declared', 'closed'
);
CREATE TYPE offer_status AS ENUM (
  'pending', 'accepted', 'locked', 'withdrawn', 'conflict'
);
CREATE TYPE report_type AS ENUM ('nirf', 'internal', 'recruiter');
CREATE TYPE report_status AS ENUM ('draft', 'final');

-- ============================================================
-- TABLES
-- ============================================================

-- Users (extends Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role DEFAULT 'viewer',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Departments
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Academic Years
CREATE TABLE academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT UNIQUE NOT NULL,
  start_year INTEGER NOT NULL,
  is_current BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Students
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  roll_number TEXT UNIQUE NOT NULL,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  cgpa NUMERIC(3,1) CHECK (cgpa >= 0 AND cgpa <= 10),
  active_backlogs INTEGER DEFAULT 0 CHECK (active_backlogs >= 0),
  academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
  is_registered BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Companies
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Offer Tiers
CREATE TABLE offer_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  min_ctc_lpa NUMERIC(4,1),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Drives
CREATE TABLE drives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL,
  tier_id UUID REFERENCES offer_tiers(id) ON DELETE SET NULL,
  status drive_status DEFAULT 'draft',
  academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
  drive_date DATE,
  deadline TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Offers
CREATE TABLE offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  drive_id UUID REFERENCES drives(id) ON DELETE CASCADE,
  ctc_lpa NUMERIC(4,1) CHECK (ctc_lpa > 0),
  status offer_status DEFAULT 'pending',
  resolution TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, drive_id)
);

-- Eligibility Rules
CREATE TABLE eligibility_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_id UUID REFERENCES drives(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  operator TEXT NOT NULL,
  value JSONB NOT NULL,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Global Policies (per drive)
CREATE TABLE global_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_id UUID REFERENCES drives(id) ON DELETE CASCADE UNIQUE,
  enforce_one_offer_per_student BOOLEAN DEFAULT true,
  block_dream_reapplication BOOLEAN DEFAULT false,
  auto_freeze_eligibility BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Reports
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  report_type report_type NOT NULL,
  academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  status report_status DEFAULT 'draft',
  data JSONB DEFAULT '{}',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Audit Trail
CREATE TABLE audit_trail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_students_department ON students(department_id);
CREATE INDEX idx_students_academic_year ON students(academic_year_id);
CREATE INDEX idx_students_roll_number ON students(roll_number);
CREATE INDEX idx_drives_company ON drives(company_id);
CREATE INDEX idx_drives_status ON drives(status);
CREATE INDEX idx_drives_academic_year ON drives(academic_year_id);
CREATE INDEX idx_offers_student ON offers(student_id);
CREATE INDEX idx_offers_drive ON offers(drive_id);
CREATE INDEX idx_offers_status ON offers(status);
CREATE INDEX idx_eligibility_rules_drive ON eligibility_rules(drive_id);
CREATE INDEX idx_reports_type ON reports(report_type);
CREATE INDEX idx_reports_academic_year ON reports(academic_year_id);
CREATE INDEX idx_audit_trail_entity ON audit_trail(entity_type, entity_id);

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO departments (name) VALUES
  ('CSE'), ('ECE'), ('ME'), ('IT'), ('CE');

INSERT INTO offer_tiers (name, min_ctc_lpa) VALUES
  ('Mass', 3.0),
  ('Core', 6.0),
  ('Dream', 12.0),
  ('Super Dream', 20.0);

INSERT INTO academic_years (label, start_year, is_current) VALUES
  ('AY 2025-26', 2025, true),
  ('AY 2024-25', 2024, false),
  ('AY 2023-24', 2023, false);

-- ============================================================
-- ROW LEVEL SECURITY (optional, enable via Supabase dashboard)
-- ============================================================

-- ALTER TABLE students ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE drives ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
