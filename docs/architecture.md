# OpsDeck Architecture

OpsDeck follows a strict layered MERN architecture separating HTTP transport, validation, business logic, database persistence, and React UI state.

## High-Level Component Flow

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

## Backend Layer Responsibilities

1. **Routes (`server/src/routes/`)**: Maps REST endpoints under `/api/v1` and attaches `requireAuth` and `validate(schema)` middleware.
2. **Validators (`server/src/validators/`)**: Enforces strict input schemas via `zod` for `body`, `params` (24-character ObjectId format), and `query` filters before controllers execute.
3. **Controllers (`server/src/controllers/`)**: Unwrap validated inputs, delegate to service functions via `asyncHandler`, and respond with a uniform `{ success, message, data, meta }` envelope.
4. **Services (`server/src/services/`)**: Hold domain logic:
   - Atomic `INC-1001+` sequential incident key generation via `Counter`.
   - Strict incident status state machine (`VALID_INCIDENT_TRANSITIONS`).
   - Resolution gate requiring a `rootCause` summary (`>= 10` characters) before resolving.
   - Referential integrity checks (preventing deletion of `Service` documents linked to incidents; unlinking deleted `Runbook` references).
   - MongoDB aggregation pipelines in `getDashboardStats`.
5. **Error Middleware (`server/src/middlewares/errorHandler.js`)**: Converts `AppError`, Mongoose `ValidationError`/`CastError`, MongoDB duplicate key `11000`, JWT errors, and malformed JSON into predictable HTTP status codes (`400`, `401`, `404`, `409`, `500`).

## Data Model Relationships

```mermaid
erDiagram
    USER ||--o{ SERVICE : creates
    USER ||--o{ RUNBOOK : authors
    USER ||--o{ INCIDENT : reports_or_assigned
    SERVICE ||--o{ INCIDENT : impacted_by
    SERVICE ||--o{ RUNBOOK : associated_with
    RUNBOOK ||--o{ INCIDENT : guides

    INCIDENT {
        string incidentKey UK
        string title
        string severity
        string status
        string rootCause
        date resolvedAt
        array timeline
    }
```

## Frontend Structure

- **`client/src/api/`**: Centralized `fetch` wrapper (`http.js`) injecting JWT tokens, parsing backend error details, and triggering logout on `401` responses.
- **`client/src/context/AuthContext.jsx`**: Restores active user session on reload via `/api/v1/auth/me`.
- **`client/src/pages/`**: Route-level views (`DashboardPage`, `IncidentsPage`, `IncidentDetailPage`, `ServicesPage`, `RunbooksPage`, `LoginPage`).
- **`client/src/components/`**: Shared UI primitives (`StatusBadge`, `ErrorBanner`, `Modal`, `Layout`) and resource forms.
