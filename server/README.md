# TnP Platform — Backend API

Express.js REST API for the Training & Placement Management Platform.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express 5
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (JWT)
- **Validation:** Zod

## Project Structure

```
server/
├── server.js                  # Entry point
├── .env.example               # Environment template
├── sql/
│   └── schema.sql             # Full database schema + seed data
└── src/
    ├── config/
    │   └── supabase.js        # Supabase client init
    ├── middleware/
    │   ├── auth.js            # JWT verification + role check
    │   ├── validate.js        # Zod validation factory
    │   └── errorHandler.js    # Global error handler
    ├── routes/
    │   ├── auth.js            # Register, login, logout, /me
    │   ├── students.js        # Student CRUD + list/filter
    │   ├── companies.js       # Company CRUD
    │   ├── drives.js          # Drive CRUD + status transitions
    │   ├── offers.js          # Offer CRUD + conflict resolution
    │   ├── eligibility.js     # Rules CRUD + policy + evaluate
    │   ├── dashboard.js       # Aggregated KPIs, trends, feeds
    │   └── reports.js         # NIRF/internal report CRUD
    ├── schemas/
    │   ├── auth.js            # Register/login validation
    │   ├── student.js         # Student validation
    │   ├── company.js         # Company validation
    │   ├── drive.js           # Drive validation
    │   ├── offer.js           # Offer validation
    │   ├── eligibility.js     # Eligibility rule validation
    │   └── report.js          # Report validation
    └── utils/
        ├── eligibilityEngine.js  # Rule evaluation logic
        └── offerResolver.js      # Conflict detection + resolution
```

## Setup

### 1. Install dependencies

```bash
cd server
npm install
```

### 2. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project, and note:
- Project URL
- Anon key
- Service role key

### 3. Set up the database

In the Supabase dashboard, go to **SQL Editor** and run the contents of `sql/schema.sql`. This creates all tables, enums, indexes, and seed data.

### 4. Create auth user

After running the schema, create an admin user via the Supabase dashboard (Authentication → Users → Add user) or via the API:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tnp.edu",
    "password": "admin123",
    "full_name": "Admin User",
    "role": "admin"
  }'
```

### 5. Configure environment

```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

### 6. Start the server

```bash
npm run dev    # development (with nodemon)
npm start      # production
```

The server runs on `http://localhost:5000`.

## API Endpoints

### Auth

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/auth/register` | `{ email, password, full_name, role }` | No |
| POST | `/api/auth/login` | `{ email, password }` | No |
| POST | `/api/auth/logout` | — | Yes |
| GET | `/api/auth/me` | — | Yes |

### Dashboard

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/dashboard/stats` | KPIs (students, placement %, CTCs) | Yes |
| GET | `/api/dashboard/drives/live` | Live drive feed | Yes |
| GET | `/api/dashboard/offers/recent` | Recent accepted offers | Yes |
| GET | `/api/dashboard/branch-snapshot` | Branch-wise placement stats | Yes |
| GET | `/api/dashboard/trends` | Monthly placement trends | Yes |

### Students

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/students` | Query: `department_id`, `academic_year_id`, `search`, `page`, `limit` | Yes |
| GET | `/api/students/:id` | — | Yes |
| POST | `/api/students` | `{ name, roll_number, department_id, cgpa, ... }` | Admin |
| PUT | `/api/students/:id` | Same as above | Admin |
| DELETE | `/api/students/:id` | — | Admin |
| GET | `/api/students/:id/offers` | — | Yes |

### Companies

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/companies` | — | Yes |
| GET | `/api/companies/:id` | — | Yes |
| POST | `/api/companies` | `{ name, logo_url? }` | Admin |
| PUT | `/api/companies/:id` | Same as above | Admin |
| DELETE | `/api/companies/:id` | — | Admin |

### Drives

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/drives` | Query: `status`, `academic_year_id`, `company_id` | Yes |
| GET | `/api/drives/:id` | — | Yes |
| POST | `/api/drives` | `{ company_id, role_title, tier_id, academic_year_id, ... }` | Admin |
| PUT | `/api/drives/:id` | Same as above | Admin |
| PUT | `/api/drives/:id/status` | `{ status }` | Admin |

**Valid status transitions:**
- `draft` → `registration_open`
- `registration_open` → `pre_placement_talk`, `closed`
- `pre_placement_talk` → `interviews`, `closed`
- `interviews` → `result_declared`, `closed`
- `result_declared` → `closed`

### Offers

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/offers` | Query: `drive_id`, `student_id`, `status` | Yes |
| GET | `/api/offers/pending` | — | Yes |
| GET | `/api/offers/stats` | — | Yes |
| GET | `/api/offers/deadlines` | — | Yes |
| POST | `/api/offers` | `{ student_id, drive_id, ctc_lpa }` | Admin/Officers |
| PUT | `/api/offers/:id/resolve` | `{ resolution, status }` | Admin/Officers |
| POST | `/api/offers/simulate` | `{ student_id }` | Yes |

### Eligibility

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/eligibility/:driveId/rules` | — | Yes |
| PUT | `/api/eligibility/:driveId/rules` | `{ rules: [{ field_name, operator, value }] }` | Admin/Officers |
| GET | `/api/eligibility/:driveId/policies` | — | Yes |
| PUT | `/api/eligibility/:driveId/policies` | `{ enforce_one_offer_per_student?, ... }` | Admin/Officers |
| GET | `/api/eligibility/:driveId/evaluate` | — | Yes |

### Reports

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/reports` | Query: `report_type`, `academic_year_id` | Yes |
| GET | `/api/reports/:id` | — | Yes |
| POST | `/api/reports` | `{ title, report_type, academic_year_id, data? }` | Admin/Officers |
| PUT | `/api/reports/:id` | Same as above | Admin/Officers |
| POST | `/api/reports/:id/generate` | — | Admin |

## Roles

| Role | Permissions |
|------|-------------|
| `admin` | Full access — CRUD on all resources, manage users |
| `tnp_officer` | Manage drives, offers, eligibility rules, reports |
| `viewer` | Read-only access to all resources |

## Key Business Logic

### Eligibility Engine

Evaluates student eligibility for a drive based on configurable rules:
- **Rules:** Field (CGPA, backlogs, branch) + operator (`>=`, `=`, `IN`, etc.) + value
- **Policies:** One-offer-per-student enforcement, dream reapplication blocking, auto-freeze
- Returns `{ eligible: [...], ineligible: [...], stats: { ... } }`

### Offer Conflict Resolver

When a student receives offers from multiple drives:
- Detects conflicts automatically
- Auto-resolves by tier priority: Super Dream > Dream > Core > Mass
- Flags for manual review when tiers are equal or policies block resolution

### Drive Status Machine

Drives follow a strict status progression. Each transition is validated server-side. Invalid transitions return a 400 error with allowed next states.
