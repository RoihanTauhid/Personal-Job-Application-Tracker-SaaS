# Personal Job Application Tracker — Backend (Golang + Gin)

## Prerequisites
- Go 1.22+
- PostgreSQL 15+

## Environment Variables
Copy `.env.example` to `.env`:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSLMODE`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `JWT_ACCESS_TTL_MINUTES`, `JWT_REFRESH_TTL_DAYS`
- `COOKIE_DOMAIN`, `COOKIE_SECURE`, `COOKIE_SAMESITE`
- `FRONTEND_URL`
- `STORAGE_PATH` (default `./storage/cvs`, private directory)
- `TRASH_RETENTION_DAYS` (default `30`), `TRASH_CLEANUP_CRON` (default `0 2 * * *`)

## Migrations
```bash
go run ./cmd/migrate up
go run ./cmd/migrate version
go run ./cmd/migrate down   # rolls back 1 migration
```

## Run Server
```bash
go run ./cmd/api
```

## Run Tests
```bash
go test -race -v ./...
```
