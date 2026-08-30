# PlacementOS

Policy-driven Training & Placement Cell platform. Multi-tenant SaaS — one deployment per college.

## Architecture

```
┌──────────────────────────────────────────┐
│  College Instance (per tenant)           │
│  ┌───────────┐  ┌───────────┐  ┌──────┐ │
│  │ web:3000  │→ │server:8000│→ │ DB   │ │
│  │ Next.js 16│  │ FastAPI   │  │Supabase│ │
│  └───────────┘  └───────────┘  └──────┘ │
└──────────────────────────────────────────┘
```

**Stack:**
- **Frontend:** Next.js 16 (App Router) + React 19 + Tailwind CSS v4
- **Backend:** FastAPI + Pydantic v2 + SQLAlchemy Core + asyncpg
- **Database:** Supabase/Postgres (one project per college, RLS-based multi-user)
- **Auth:** Supabase Auth (GoTrue) + JWT verification (HS256/ES256/RS256)

## Quick Start (Development)

### Prerequisites
- Node.js 20+
- Python 3.12+
- [uv](https://docs.astral.sh/uv/) package manager
- Supabase project (or local Supabase instance)

### 1. Database setup

In your Supabase SQL Editor, run in order:
1. `server/migrations/migration001.sql` — schema (22 tables, RLS, triggers)
2. `server/seeds/dev_seed.sql` — base seed (tiers, 1 student, 1 company)
3. `server/seeds/dev_dummy_data.sql` — test data (12 students, 3 drives, offers)

### 2. Backend

```bash
cd server
cp .env.example .env    # fill in Supabase credentials
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

API docs at `http://localhost:8000/docs`.

### 3. Frontend

```bash
cd web
cp .env.example .env    # set NEXT_PUBLIC_API_URL
npm install
npm run dev
```

App at `http://localhost:3000`.

## Docker Deployment

### Single college (docker compose)

```bash
cp server/.env.example server/.env   # fill in credentials
docker compose up --build
```

Starts `web` on `:3000` and `server` on `:8000`.

### Onboard new college

```bash
./provision.sh "College Name" "slug" \
  "https://xyz.supabase.co" "jwt-secret" \
  "postgresql+asyncpg://..." "postgresql+asyncpg://..."

cd deployments/slug
docker compose up --build
```

## Project Structure

```
├── server/                     # FastAPI backend
│   ├── app/
│   │   ├── core/               # config, auth, DB pools, deps, exceptions
│   │   ├── engine/             # eligibility engine (12 predicates, evaluator)
│   │   ├── models/             # Pydantic schemas (policy, drive, offer, etc.)
│   │   ├── repositories/       # DB queries (policies, drives, students, offers)
│   │   ├── routers/            # API endpoints (auth, drives, policies, me, recruiter)
│   │   ├── services/           # business logic (publish_flow, apply_flow)
│   │   └── main.py             # FastAPI app + middleware
│   ├── migrations/             # SQL schema
│   ├── seeds/                  # dev seed data
│   ├── tests/engine/           # 57 eligibility engine tests
│   ├── pyproject.toml
│   └── uv.lock
├── web/                        # Next.js frontend
│   ├── app/
│   │   ├── student/            # student portal (drives, applications, offers, profile)
│   │   ├── recruiter/          # recruiter portal (drives, applicants, offers)
│   │   ├── (dashboard)/        # admin portal (policies, eligibility, offers, reports)
│   │   └── login/              # auth page
│   ├── components/             # shared components (auth, eligibility store, nav)
│   ├── lib/                    # apiFetch utility
│   └── proxy.ts                # route protection
├── Dockerfile.web
├── Dockerfile.server
├── docker-compose.yml
├── provision.sh                # new college provisioning script
└── .dockerignore
```

## API Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/auth/login` | Public | Email + password login |
| POST | `/auth/signup` | Public | Register new user |
| GET | `/me/dashboard` | Student | Bulk: profile + eligibility + applications + offers |
| GET | `/me/profile` | Student | Get profile |
| PATCH | `/me/profile` | Student | Update profile |
| GET | `/me/offers` | Student | List offers |
| PATCH | `/me/offers/{id}` | Student | Accept/decline offer |
| GET | `/policies` | Any | List eligibility policies |
| GET | `/policies/{id}` | Any | Get single policy |
| POST | `/policies` | Admin | Create policy |
| PATCH | `/policies/{id}` | Admin | Update policy |
| DELETE | `/policies/{id}` | Admin | Deactivate policy |
| GET | `/drives` | Any | List drives |
| POST | `/drives` | Admin | Create drive |
| POST | `/drives/{id}/publish` | Admin | Publish drive |
| GET | `/recruiter/drives` | Recruiter | List recruiter's drives |
| GET | `/recruiter/drives/{id}/applicants` | Recruiter | List applicants |
| POST | `/recruiter/applications/{id}/shortlist` | Recruiter | Shortlist applicant |
| POST | `/recruiter/applications/{id}/reject` | Recruiter | Reject applicant |
| POST | `/recruiter/offers` | Recruiter | Extend offer |

## RBAC (7 roles)

| Role | Access |
|------|--------|
| `platform_admin` | Full system access |
| `tpc_super_admin` | TPC admin console |
| `dept_coordinator` | Department-level management |
| `approver` | Approve/reject actions |
| `auditor` | Read-only audit access |
| `student` | Student portal |
| `company_recruiter` | Recruiter portal |

## Eligibility Engine

12 predicates evaluated against a recursive condition tree (AND/OR/NOT):

| Predicate | Checks |
|-----------|--------|
| `cgpa` | CGPA >= threshold |
| `active_backlog_count` | Backlogs <= limit |
| `attendance_percent` | Attendance >= threshold |
| `has_active_debarment` | Active debarment exists |
| `has_no_offer` | No accepted offer |
| `current_offer_tier` | Best offer tier comparison |
| `new_ctc_multiplier` | CTC >= multiplier * current CTC |
| `applied_count_in_tier` | Applications in tier >= threshold |
| `days_since_last_rejection` | Cooldown period check |
| `department_code_in` | Department whitelist |
| `reservation_category_in` | Category whitelist |
| `within_window` | Time-window check |

## Scripts

```bash
# Backend
cd server
uv run uvicorn app.main:app --reload    # dev server
uv run pytest tests/engine/ -q          # 57 tests
uv run python -m py_compile app/main.py # type check

# Frontend
cd web
npm run dev      # dev server with hot reload
npm run build    # production build
npm run lint     # ESLint (0 errors expected)
```
