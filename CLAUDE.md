# Leave Management System (LMS) — Claude Project Context

## Project Overview

A centralised Employee Leave Management System replacing manual leave tracking.
Jira project: **MAT** · Epic: **MAT-1**
Ticket coordination layer: [`ticket-map.json`](ticket-map.json)

---

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript |
| Backend | Node.js |
| Database | PostgreSQL |
| Issue tracking | Jira (project: MAT) |

---

## Development Process — PIV Loop

Every piece of work must follow the **Plan → Implement → Verify** cycle. No exceptions.

### Plan
- Read the Jira ticket (key is in `ticket-map.json`).
- Confirm acceptance criteria before writing a single line of code.
- For any architectural decision, write a short plan and get explicit approval before proceeding.
- Never begin implementation without a plan on the table.

### Implement
- Follow clean architecture: separate concerns across domain, application, infrastructure, and presentation layers.
- Write the test first (TDD), then the implementation.
- One Jira ticket = one focused branch.

### Verify
- All tests must pass.
- Step through each acceptance criterion from the Jira ticket and confirm it is met.
- Run a security review on every PR that touches auth, data access, or external integrations.
- Update documentation before marking a ticket Done.

---

## Definition of Done

A ticket is **Done** only when all four conditions are true:

- [ ] Tests pass (unit + integration).
- [ ] Every acceptance criterion on the Jira ticket is verified.
- [ ] Security review completed (auth, input validation, data exposure).
- [ ] Documentation updated (API docs, README, or inline — whichever applies).

---

## Coding Standards

### General
- Never implement without a plan.
- Ask for approval before major architectural changes (database schema, auth model, API contract changes, new third-party dependencies).
- No dead code, no commented-out blocks — delete or don't write.
- No magic numbers or magic strings — use named constants.

### TypeScript / React
- Strict mode on (`"strict": true` in tsconfig).
- No `any` — use proper types or `unknown` with type guards.
- Functional components only; no class components.
- Co-locate component tests with the component (`*.test.tsx`).

### Node.js / Backend
- Validate all external input at the boundary (request bodies, query params, env vars).
- Never log secrets or PII.
- Database queries through the repository layer only — no raw SQL in route handlers.
- Use parameterised queries; never interpolate user input into SQL.

### PostgreSQL
- All schema changes via migrations (never alter prod schema manually).
- Every migration must be reversible (include a `down` migration).
- Index foreign keys and any column used in WHERE clauses.

---

## Security Rules

- Never commit secrets — use `.env` (already in `.gitignore`).
- Sanitise and validate all user-supplied data before it touches the database.
- Enforce RBAC on every API endpoint (Employee / Manager / HR Admin / Super Admin).
- Any endpoint touching PII requires an audit log entry.
- Run `npm audit` before every PR merge.

---

## Project Files

| File | Purpose |
|------|---------|
| `ticket-map.json` | Maps every Jira ticket key to its PRD section, requirements, and AC items — the PIV coordination layer |
| `PRD.md` | Product Requirements Document — source of truth for scope and acceptance criteria |
| `.env` | Local secrets (never committed) |
| `scripts/create-jira-tickets.js` | One-shot script that bootstrapped Jira from PRD.md |

---

## Jira Ticket Index

| Key | Type | Title |
|-----|------|-------|
| MAT-1 | Epic | ELMS — Employee Leave Management System |
| MAT-2 | Task | [4.1] Leave Request & Approval |
| MAT-3 | Task | [4.2] Leave Balance & Accrual |
| MAT-4 | Task | [4.3] Leave Calendar & Team Visibility |
| MAT-5 | Task | [4.4] Policy Configuration (HR Admin) |
| MAT-6 | Task | [4.5] Reporting & Analytics |
| MAT-7 | Task | [4.6] Integrations |
| MAT-8 | Subtask | [AC] Leave request — balance validation on submit |
| MAT-9 | Subtask | [AC] Leave request — approval triggers balance update |
| MAT-10 | Subtask | [AC] Leave request — insufficient balance blocks submit |
| MAT-11 | Subtask | [AC] Accrual — monthly increment executes correctly |
| MAT-12 | Subtask | [AC] Reporting — report generated within 30 seconds |
| MAT-13 | Subtask | [AC] Escalation — 48h unanswered request escalates |

Full detail (URLs, requirements, AC text) is in [`ticket-map.json`](ticket-map.json).
