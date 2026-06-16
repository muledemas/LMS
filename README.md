# Leave Management System (LMS)

A centralised Employee Leave Management System replacing manual leave tracking processes.

## Stack

- **Frontend:** React + TypeScript
- **Backend:** Node.js
- **Database:** PostgreSQL

## Project Structure

```
LMS/
├── docs/           # Architecture decisions, API specs, runbooks
├── frontend/       # React + TypeScript application
├── backend/        # Node.js API server
├── scripts/        # Developer tooling and automation
├── CLAUDE.md       # AI assistant project context and coding rules
├── PRD.md          # Product Requirements Document
├── ticket-map.json # Jira ticket coordination layer (PIV loop)
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd LMS

# Copy environment variables
cp .env.example .env
# Fill in values in .env

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### Running the app

```bash
# Backend
cd backend && npm run dev

# Frontend (separate terminal)
cd frontend && npm run dev
```

## Development Process

This project uses the **PIV loop**: Plan → Implement → Verify.

Every feature maps to a Jira ticket in project **MAT**. See [`ticket-map.json`](ticket-map.json) for the full ticket index and [`CLAUDE.md`](CLAUDE.md) for coding rules and Definition of Done.

## Jira Project

- Project key: `MAT`
- Epic: `MAT-1` — ELMS Employee Leave Management System
- PRD: [`PRD.md`](PRD.md)
