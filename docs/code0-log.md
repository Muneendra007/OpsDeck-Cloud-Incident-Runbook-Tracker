# Code0 (frigga.code0) Development Activity Log

Use this template while working inside **VS Code** with the **Code0** extension (`https://marketplace.visualstudio.com/items?itemName=frigga.code0`) so your submission captures **3–5 authentic, verified activities** before you finalize `README.md` and push to GitHub.

> [!IMPORTANT]
> Only record activities you actually executed and verified in VS Code using Code0. Copy the completed summaries into the **AI Development Experience** section of `README.md` before submission.

---

## Activity 1: Schema & Index Audit (`server/src/models/`)
- **Status:** `[ ] Pending — Run in VS Code with Code0`
- **Target Files:** `server/src/models/Incident.js`, `server/src/models/Service.js`, `server/src/models/Runbook.js`
- **Prompt / Goal Used in Code0:** Ask Code0 to 
- **How Code0 Helped:** _(Document Code0's response and suggestions here)_
- **What I Independently Verified:** _(e.g., checked `listIncidents` query filters against declared indexes, tested duplicate slug `409` error handling)_
- **Final Outcome:** _(Summarize what you kept, adjusted, or rejected)_

## Activity 2: Incident State Machine & Aggregation Review (`server/src/services/incident.service.js`)
- **Status:** `[ ] Pending — Run in VS Code with Code0`
- **Target Files:** `server/src/services/incident.service.js`, `server/src/validators/incident.validator.js`
- **Prompt / Goal Used in Code0:** Ask Code0 to check edge cases in `transitionIncidentStatus` (such as reopening a resolved incident or resolving without `rootCause`) and review `getDashboardStats` MongoDB aggregation stages.
- **How Code0 Helped:** _(Document Code0's analysis here)_
- **What I Independently Verified:** _(e.g., ran `npm --prefix server test` and verified `avgResolutionMinutes` manually against seeded timestamps)_
- **Final Outcome:** _(Summarize outcome)_

## Activity 3: Frontend Form Validation & Error Handling (`client/src/pages/`)
- **Status:** `[ ] Pending — Run in VS Code with Code0`
- **Target Files:** `client/src/pages/IncidentDetailPage.jsx`, `client/src/components/IncidentFormModal.jsx`
- **Prompt / Goal Used in Code0:** Use Code0 to review accessibility, inline validation messages, and loading/error state handling during API mutations.
- **How Code0 Helped:** _(Document suggestions applied)_
- **What I Independently Verified:** _(Tested invalid inputs, network error states, and `400` server error banners in the browser)_
- **Final Outcome:** _(Summarize outcome)_

## Activity 4: API Negative-Path Test Expansion (`server/tests/`)
- **Status:** `[ ] Pending — Run in VS Code with Code0`
- **Target Files:** `server/tests/workflows.test.js`
- **Prompt / Goal Used in Code0:** Ask Code0 to identify missing negative test cases (auth failures, `409` service deletion guard, invalid ObjectId `CastError`, unauthorized token).
- **How Code0 Helped:** _(Document generated/suggested cases)_
- **What I Independently Verified:** _(Confirmed each test fails without the corresponding guard and passes with it via Vitest)_
- **Final Outcome:** _(Summarize outcome)_
