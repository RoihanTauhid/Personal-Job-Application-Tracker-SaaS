package dashboard_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"

	"personal-job-tracker/internal/app"
	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/database"
	"personal-job-tracker/internal/platform/logger"
)

func setupRouter(t *testing.T) (http.Handler, func()) {
	t.Helper()
	dbUser := os.Getenv("TEST_DB_USER")
	if dbUser == "" {
		dbUser = "roii"
	}
	cfg := &config.Config{
		AppEnv:             "test",
		AppPort:            "8080",
		DBHost:             "localhost",
		DBPort:             "5432",
		DBUser:             dbUser,
		DBName:             "personal_job_tracker_test",
		DBSSLMode:          "disable",
		JWTAccessSecret:    "test-access-secret-key-32-chars-min",
		JWTRefreshSecret:   "test-refresh-secret-key-32-chars-min",
		JWTAccessTTL:       15 * time.Minute,
		JWTRefreshTTL:      7 * 24 * time.Hour,
		CookieSameSite:     "lax",
		FrontendURL:        "http://localhost:3000",
		StoragePath:        t.TempDir(),
		TrashRetentionDays: 30,
		TrashCleanupCron:   "0 2 * * *",
	}
	absMigrations, _ := filepath.Abs("../../../migrations")
	m, err := migrate.New("file://"+absMigrations, cfg.MigrationURL())
	if err != nil {
		t.Fatalf("init migrate: %v", err)
	}
	if err := m.Up(); err != nil && err != migrate.ErrNoChange {
		t.Fatalf("migrate up: %v", err)
	}
	_, _ = m.Close()

	db, err := database.NewPostgres(cfg)
	if err != nil {
		t.Fatalf("connect db: %v", err)
	}
	db.Exec("DELETE FROM users WHERE email = 'dash@example.com'")

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}
	return app.NewRouter(container), func() {
		db.Exec("DELETE FROM users WHERE email = 'dash@example.com'")
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}
}

func doJSON(t *testing.T, r http.Handler, method, path string, body any, cookies []*http.Cookie, csrf string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "http://localhost:3000")
	if csrf != "" {
		req.Header.Set("X-CSRF-Token", csrf)
	}
	for _, c := range cookies {
		req.AddCookie(c)
	}
	rr := httptest.NewRecorder()
	r.ServeHTTP(rr, req)
	return rr
}

func TestDashboardCountsAndTrashExclusion(t *testing.T) {
	r, cleanup := setupRouter(t)
	defer cleanup()

	doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Dash User",
		"email":     "dash@example.com",
		"password":  "StrongPass123",
	}, nil, "")
	loginRes := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "dash@example.com",
		"password": "StrongPass123",
	}, nil, "")
	cookies := loginRes.Result().Cookies()
	var csrf string
	for _, c := range cookies {
		if c.Name == "csrf_token" {
			csrf = c.Value
		}
	}

	statuses := []string{
		"Wishlist",   // total +1, NOT active
		"Applied",    // total +1, active +1
		"Screening",  // total +1, active +1
		"Assessment", // total +1, active +1
		"Interview",  // total +1, active +1, interviews +1
		"Offering",   // total +1, active +1, offering +1
		"Accepted",   // total +1, NOT active, accepted +1
		"Rejected",   // total +1, NOT active, rejected +1
		"Withdrawn",  // total +1, NOT active
	}

	var toTrashID string
	for i, st := range statuses {
		payload := map[string]any{
			"company_name": "Company",
			"job_position": "Role",
			"status":       st,
		}
		if st != "Wishlist" {
			payload["applied_at"] = "2026-12-01"
		}
		res := doJSON(t, r, http.MethodPost, "/api/v1/applications", payload, cookies, csrf)
		if res.Code != http.StatusCreated {
			t.Fatalf("create %s failed: %d %s", st, res.Code, res.Body.String())
		}
		if i == 0 {
			var created struct {
				Data struct {
					ID string `json:"id"`
				} `json:"data"`
			}
			_ = json.Unmarshal(res.Body.Bytes(), &created)
			toTrashID = created.Data.ID
		}
	}

	// Move Wishlist app to Trash -> should drop total from 9 to 8
	delRes := doJSON(t, r, http.MethodDelete, "/api/v1/applications/"+toTrashID, nil, cookies, csrf)
	if delRes.Code != http.StatusOK {
		t.Fatalf("soft delete failed: %d", delRes.Code)
	}

	dashRes := doJSON(t, r, http.MethodGet, "/api/v1/dashboard", nil, cookies, "")
	if dashRes.Code != http.StatusOK {
		t.Fatalf("expected 200 on dashboard, got %d", dashRes.Code)
	}

	var body struct {
		Data struct {
			TotalApplications  int64 `json:"total_applications"`
			ActiveApplications int64 `json:"active_applications"`
			Interviews         int64 `json:"interviews"`
			Offering           int64 `json:"offering"`
			Accepted           int64 `json:"accepted"`
			Rejected           int64 `json:"rejected"`
			LatestApplications []any `json:"latest_applications"`
		} `json:"data"`
	}
	_ = json.Unmarshal(dashRes.Body.Bytes(), &body)

	if body.Data.TotalApplications != 8 ||
		body.Data.ActiveApplications != 5 ||
		body.Data.Interviews != 1 ||
		body.Data.Offering != 1 ||
		body.Data.Accepted != 1 ||
		body.Data.Rejected != 1 ||
		len(body.Data.LatestApplications) != 5 {
		t.Fatalf("unexpected dashboard summary: %+v", body.Data)
	}
}
