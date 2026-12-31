# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (Go)
- **Run server:** `cd backend && go run ./cmd/server`
- **Run tests:** `cd backend && go test ./...`
- **Run single test:** `cd backend && go test ./path/to/package -run TestName`

### Frontend (Next.js)
- **Run web:** `cd web && npm run dev`
- **Run landing page:** `cd landing-page && npm run dev`
- **Install dependencies:** `npm ci` (inside respective directories)
- **Lint:** `npm run lint`

## Architecture

Qora Book is a multi-tenant bookkeeping application.

- **Backend (`backend/`):** A Go service providing the API. It manages multi-tenancy and uses PostgreSQL for storage.
- **Frontend (`web/`):** A Next.js application for the bookkeeping interface.
- **Landing Page (`landing-page/`):** A separate Next.js site for marketing.
- **Database:** PostgreSQL. Migrations are located in the `migrations/` directory.

### Key Concepts
- **Multi-tenancy:** The application supports multiple organizations (tenants). See [docs/adr/001-multi-tenant.md](docs/adr/001-multi-tenant.md).
- **Security:** Sessions are handled via cookies. Administrative actions and multi-tenancy management are protected via super admin features.
- **Deployment:** The API, Web, and Landing Page are intended to be deployed as separate services. CORS settings in the backend must be configured to allow access from the web application's origin.
