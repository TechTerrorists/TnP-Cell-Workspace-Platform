# TnP Platform — Frontend

Next.js 16 application for the Training & Placement Management Platform.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript
- **Fonts:** Hanken Grotesk (headlines), Inter (body), Material Symbols Outlined (icons)

## Project Structure

```
web/
├── app/
│   ├── layout.tsx                # Root layout — fonts, metadata, global shell
│   ├── globals.css               # Tailwind v4 config + design system tokens
│   └── (dashboard)/              # Route group (no URL segment)
│       ├── layout.tsx            # Shared layout — sidebar + top nav + mobile bottom nav
│       ├── page.tsx              # Dashboard — KPIs, charts, branch stats, drive feed
│       ├── eligibility/
│       │   └── page.tsx          # Eligibility rule builder + matched students panel
│       ├── offers/
│       │   └── page.tsx          # Offer policy enforcement + conflict resolution
│       └── reports/
│           └── page.tsx          # NIRF reports + analytics + export
├── public/                       # Static assets
├── UI-UX Design/                 # Reference mockups and design system
├── package.json
├── tsconfig.json
├── postcss.config.mjs
├── eslint.config.mjs
└── next.config.ts
```

## Setup

### 1. Install dependencies

```bash
cd web
npm install
```

### 2. Start the dev server

```bash
npm run dev
```

The app runs on `http://localhost:3000`.

## Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Dashboard | KPIs (total students, placement %, CTCs), bar chart, branch-wise stats, live drive feed, recent offers |
| `/eligibility` | Eligibility | Visual condition builder for drive rules (CGPA, backlogs, branch), global policy toggles, matched students panel with donut chart |
| `/offers` | Offers | Pending resolutions table, tier legend, policy simulation (before/after), conflict stats, deadline timers |
| `/reports` | Reports | NIRF report form, salary trend KPI, 5-year placement chart, recent report history |

## Shared Layout

All dashboard pages share a common layout (`(dashboard)/layout.tsx`):

- **Sidebar** — Fixed 80px black strip with icon navigation. Active state highlighted with lime accent.
- **Top bar** — Floating pill-shaped container with nav tabs, notification bell, user avatar.
- **Mobile bottom nav** — Responsive bottom navigation bar on screens < 768px.
- **Active state** — Determined via `usePathname()` for correct highlighting per route.

## Design System

Based on the **Kinetic Ledger** design spec:

### Colors
| Token | Value | Usage |
|-------|-------|-------|
| Primary | `#000000` | Text, sidebar, primary buttons |
| Secondary Fixed | `#B7F64F` | Accent, active states, success indicators |
| Surface | `#FDF8F8` | Background canvas |
| Surface Container Lowest | `#FFFFFF` | Card backgrounds |
| Error | `#BA1A1A` | Error states, alerts |

### Typography
| Style | Font | Size | Weight |
|-------|------|------|--------|
| Display KPI | Hanken Grotesk | 48px | 300 |
| Headline LG | Hanken Grotesk | 32px | 600 |
| Body MD | Inter | 16px | 400 |
| Label MD | Inter | 14px | 500 |
| Label SM | Inter | 12px | 600 |

### Shapes
- Cards: `24px` border radius
- Buttons/Nav pills: `full` (pill shape)
- Hyper-rounded containers: `20-28px` radius

## Scripts

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Production build
npm start        # Start production server
npm run lint     # Run ESLint
```

## Key Components

### Bar Chart (Dashboard)
Fixed-height container with flex layout. Bars use percentage-based heights against a `220px` container. Active month highlighted in lime.

### Toggle Switches (Eligibility)
Custom CSS toggle with `:checked` state. Lime green when active, gray when inactive.

### Donut Chart (Eligibility)
CSS `conic-gradient` based chart with white inner circle. Shows eligible vs ineligible student ratio.

### Policy Simulation (Offers)
Before/after comparison grid showing offer resolution. Strikethrough effect on withdrawn offers, gradient highlight on locked offers.

### Circular Progress (Offers)
SVG-based circular progress indicators for deadline timers. Color-coded by urgency (red = critical, yellow = warning).
