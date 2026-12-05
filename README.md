# Personal Job Application Tracker (CareerTrack)

Full-Stack B2C SaaS application for managing personal job applications, recruitment status timelines, CV versions, and 30-day Trash retention.

## Repository Structure (Monorepo)

- `backend/` — Golang + Gin + GORM + PostgreSQL REST API (`Layered Modular Monolith`)
- `frontend/` — Next.js (App Router) + TypeScript + Tailwind CSS + TanStack Query + React Hook Form + Zod

## Prerequisites

- **Go** 1.22+
- **Node.js** 20+ and npm
- **PostgreSQL** 15+

## Quick Start (Local Development)

### 1. Database & Backend

1. Ensure PostgreSQL is running and create the database:
   ```bash
   psql -d postgres -c "CREATE DATABASE personal_job_tracker;"
   ```
2. Configure backend environment:
   ```bash
   cd backend
   cp .env.example .env
   # Update DB_USER / DB_PASSWORD / JWT_ACCESS_SECRET / JWT_REFRESH_SECRET as needed
   ```
3. Run versioned SQL migrations:
   ```bash
   go run ./cmd/migrate up
   ```
4. Start the Go API server (default port `8080`):
   ```bash
   go run ./cmd/api
   ```

### 2. Frontend

1. Configure frontend environment:
   ```bash
   cd frontend
   cp .env.example .env.local
   ```
2. Install dependencies and start the development server (default port `3000`):
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

## Testing & Verification

### Backend Tests
Create the test database once:
```bash
psql -d postgres -c "CREATE DATABASE personal_job_tracker_test;"
```
Run all unit & integration tests (with race detector):
```bash
cd backend
go test -race -v ./...
```

### Frontend Verification
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

## Production Architecture Notes

- Place **Nginx** in front of the Golang API and Next.js frontend with **HTTPS/TLS** enabled.
- Set `APP_ENV=production`, `COOKIE_SECURE=true`, strong 32+ char `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, and configure `COOKIE_DOMAIN` / `COOKIE_SAMESITE` (`lax` when sharing a parent domain like `app.example.com` + `api.example.com` with `COOKIE_DOMAIN=.example.com`, or `none` if cross-site).
- Keep `backend/storage/cvs/` private (never expose as a static directory) and back up PostgreSQL and `storage/cvs/` separately.
- Keep PostgreSQL closed to public internet access.
