# syntax=docker/dockerfile:1

FROM golang:1.27-alpine AS builder

WORKDIR /src

RUN apk add --no-cache ca-certificates git

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/api ./cmd/api \
    && CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/migrate ./cmd/migrate \
    && CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/seed-admin ./cmd/seed-admin \
    && CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/reset-password ./cmd/reset-password

FROM alpine:3.21

WORKDIR /app

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S appgroup \
    && adduser -S appuser -G appgroup \
    && mkdir -p /app/storage/cvs \
    && chown -R appuser:appgroup /app

COPY --from=builder /out/api /app/api
COPY --from=builder /out/migrate /app/migrate
COPY --from=builder /out/seed-admin /app/seed-admin
COPY --from=builder /out/reset-password /app/reset-password
COPY --from=builder /src/migrations /app/migrations

RUN chown -R appuser:appgroup /app/migrations

USER appuser

ENV APP_ENV=production \
    APP_PORT=8080 \
    STORAGE_PATH=/app/storage/cvs \
    MIGRATIONS_PATH=/app/migrations \
    AUTO_MIGRATE=true

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --spider -q http://127.0.0.1:8080/health || exit 1

CMD ["/app/api"]
