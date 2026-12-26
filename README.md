# OpsDeck — Cloud Incident & Runbook Tracker

OpsDeck is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built to help engineering teams manage production incidents, monitor cloud service health, and execute standardized remediation runbooks from a single operational console.

---

## Table of Contents

- [Problem & Core Workflows](#problem--core-workflows)
- [Features & Functionality](#features--functionality)
- [Technologies Used](#technologies-used)
- [Application Architecture](#application-architecture)
- [Setup & Installation](#setup--installation)
- [Running the Application](#running-the-application)
- [Testing & Quality Checks](#testing--quality-checks)
- [Screenshots & Demonstration](#screenshots--demonstration)
- [AI Development Experience (Code0)](#ai-development-experience-code0)
- [Known Limitations](#known-limitations)

---

## Problem & Core Workflows

During active outages, small engineering teams often scatter diagnostics across chat threads, lose track of service ownership, and close incidents without recording root-cause findings. OpsDeck solves this by tying **Services**, **Runbooks**, and **Incidents** together into one structured workflow:

1. **Register & Monitor Services**: Track service ownership, environment (`production`, `staging`, `development`), and health (`operational`, `degraded`, `outage`).
2. **Maintain Remediation Runbooks**: Store repeatable step-by-step playbooks with copyable CLI/SQL commands and verification timestamps.
3. **Triage & Resolve Incidents**:
   - Auto-generated sequential keys (`INC-1001`, `INC-1002`, ...)
   - Enforced lifecycle state machine (`open -> investigating -> mitigated -> resolved`)
   - **Resolution Gate**: Incidents cannot be marked `resolved` without a verified `rootCause` summary (`>= 10` characters)
   - Live activity timeline and interactive runbook checklist inside the incident detail view

---

## Features & Functionality

- **JWT Authentication + Quick Demo Sign-In**: Registration, login, protected API routes, and a 1-click seeded demo login (`alex@opsdeck.dev` / `DemoPass123!`).
- **Operational Dashboard**: Live MongoDB aggregation stats (active incidents, P1 count, average resolution time in minutes, severity breakdown, and service health summary).
- **Incidents Explorer**: Search by incident key or title, multi-filter by status/severity/service, and paginated results.
- **Incident Command View**: Validated status transitions, root-cause resolution gate, responder timeline notes, and interactive linked runbook checklist with one-click command copy.
- **Services Catalog & Integrity Guard**: Quick health status toggles and referential-integrity protection (`409 Conflict` prevents deleting a service while incidents reference it).
- **Runbooks Library**: Create/edit multi-step playbooks, filter by category/search, and mark playbooks verified.
- **Consistent Validation & Error Handling**: Zod request validation (`400`), Mongoose/MongoDB error normalization (`400`/`409`), and centralized frontend error banners.

---

## Technologies Used

- **MongoDB & Mongoose**: Document persistence, compound indexes, atomic counters, and aggregation pipelines.
- **Node.js & Express.js**: Layered REST API (`/api/v1`) with `helmet`, `cors`, `morgan`, `zod`, `bcryptjs`, and `jsonwebtoken`.
- **React.js & Vite**: SPA with `react-router-dom`, `lucide-react` icons, and custom responsive CSS design system.
- **Testing & Tooling**: `vitest`, `supertest`, `@testing-library/react`, `eslint`, `concurrently`, and `docker-compose`.

---

## Application Architecture

```mermaid
flowchart LR
    UI["React SPA (Vite)"] -->|"Bearer JWT + JSON"| Router["Express /api/v1 Router"]
    Router --> Auth["requireAuth Middleware"]
    Auth --> Val["Zod Validation Middleware"]
    Val --> Ctrl["Thin Controllers"]
    Ctrl --> Svc["Service Layer (Rules & Aggregation)"]
    Svc --> Models["Mongoose Models"]
    Models --> DB[("MongoDB")]
    Val & Ctrl & Svc -->|"next(err)"| Err["Central Error Handler"]
    Err -->|"Normalized JSON Error"| UI
```

See [docs/architecture.md](docs/architecture.md) for the full ER diagram and layer breakdown.

### Repository Layout

```text
FRIGG_Assignment/
├── docker-compose.yml       # Optional local MongoDB 7 container
├── package.json             # Root scripts (dev, seed, test, lint, build)
├── docs/
│   ├── architecture.md      # System design & ER diagram
│   ├── code0-log.md         # Activity log for Code0 usage & verification
│   └── screenshots/         # UI screenshots for README
├── server/                  # Express + Mongoose API
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── constants/       # Shared domain enums & state transitions
│   │   ├── controllers/     # Thin HTTP handlers
│   │   ├── middlewares/     # Auth, Zod validation, 404, error handler
│   │   ├── models/          # User, Service, Runbook, Incident, Counter
│   │   ├── routes/          # /api/v1 routers
│   │   ├── seed/            # Demo seed script
│   │   ├── services/        # Business rules & DB queries
│   │   ├── utils/           # AppError, asyncHandler, apiResponse, regex
│   │   └── validators/      # Zod schemas
│   └── tests/               # Supertest + Vitest integration tests
└── client/                  # React + Vite frontend
    └── src/
        ├── api/             # Fetch wrapper & resource clients
        ├── components/      # Shared UI & modal forms
        ├── context/         # AuthContext
        ├── pages/           # Dashboard, Incidents, Detail, Services, Runbooks
        ├── styles/          # Global stylesheet
        ├── tests/           # React Testing Library unit/component tests
        └── utils/           # Constants & formatters
```

---

## Setup & Installation

### Prerequisites

- **Node.js** `>= 20` (tested on `v22.21.1`) and **npm**
- **MongoDB** running locally on `127.0.0.1:27017` (or Docker to run the bundled `docker-compose.yml`)

### 1. Clone and Install Dependencies

```bash
git clone <your-public-repo-url>
cd FRIGG_Assignment
npm run install:all
```

### 2. Configure Environment Variables

Copy the example environment files if `.env` does not exist yet:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Default local settings in `server/.env.example`:
- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/opsdeck`
- `MONGO_TEST_URI=mongodb://127.0.0.1:27017/opsdeck_test`
- `CLIENT_ORIGIN=http://localhost:5173`

### 3. Start MongoDB (if not already running as a local service)

```bash
docker compose up -d
```

### 4. Seed Demo Data

```bash
npm run seed
```

Demo responder credentials created by the seed script:
- **Email:** `alex@opsdeck.dev`
- **Password:** `DemoPass123!`

---

## Running the Application

Start both the Express API (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`) concurrently from the repository root:

```bash
npm run dev
```

Or run them in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

Production frontend build:

```bash
npm run build
```

---

## Testing & Quality Checks

Run all automated checks from the root directory:

```bash
npm test      # Runs server integration suite + client component tests
npm run lint    # Runs ESLint on server and client
```

### Verified Test Coverage

- **Backend (`server/tests/`)**: `8/8` integration tests passing via `vitest` + `supertest` against MongoDB (`opsdeck_test`), covering `/api/v1/health`, auth registration/login errors, 401 protection, malformed JSON, service uniqueness & deletion conflict (`409`), incident lifecycle state machine, resolution gate (`ROOT_CAUSE_REQUIRED`), timeline notes, runbook unlinking, dashboard stats, and invalid ObjectId/query validation.
- **Frontend (`client/src/tests/`)**: `3/3` component workflow tests passing via `vitest` + `@testing-library/react`, covering login/register tab switching, offline error alert rendering, and the Incident Detail Resolution Gate client validation.

---

## Screenshots & Demonstration

> Add your screenshots to `docs/screenshots/` after starting `npm run dev` locally and update the paths below before submitting:

- `docs/screenshots/01-dashboard.png` — Operational Overview dashboard
- `docs/screenshots/02-incidents.png` — Searchable & filterable Incidents list
- `docs/screenshots/03-incident-detail.png` — Incident timeline, status gate, and linked runbook checklist
- `docs/screenshots/04-services-runbooks.png` — Services & Runbooks views

*(Optional: Add a short screen-recording link here before submission.)*

---

## AI Development Experience (Code0)

During development, the **Code0 VS Code Extension** ([frigga.code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) is used to review code structure, accelerate refactoring, and verify edge cases.

> **Action before submission:** Complete the 4 Code0 tasks inside VS Code using [docs/code0-log.md](docs/code0-log.md) and paste your verified summaries below so every item reflects real checks you personally ran and can explain.

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| :- | :--- | :--- | :--- | :--- |
| 1 | Schema & index audit (`server/src/models/`) | _Pending Code0 session in VS Code_ | _Pending verification_ | _Pending_ |
| 2 | Incident state machine & stats aggregation (`incident.service.js`) | _Pending Code0 session in VS Code_ | _Pending verification_ | _Pending_ |
| 3 | Form validation & error state UX (`IncidentDetailPage.jsx`) | _Pending Code0 session in VS Code_ | _Pending verification_ | _Pending_ |
| 4 | Negative-path API tests (`server/tests/workflows.test.js`) | _Pending Code0 session in VS Code_ | _Pending verification_ | _Pending_ |

---

## Known Limitations

- **Single-Workspace Multi-Tenancy**: Authenticated users share one organization workspace; role-based access control (`admin` vs `responder` permissions on destructive actions) is modeled on `User.role` but not yet enforced per endpoint.
- **No Real-Time WebSockets / Polling**: Incident timeline updates and dashboard metrics refresh on user action or page load rather than streaming via WebSockets / SSE.
- **Client-Side Runbook Step Checkoffs**: Checking off remediation steps inside `IncidentDetailPage` tracks local browser session state rather than persisting per-incident step completion in MongoDB.
- **In-Process Auth Tokens**: JWT logout clears the client token locally without a server-side token revocation blocklist.
