package applications_test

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

	absMigrations, err := filepath.Abs("../../../migrations")
	if err != nil {
		t.Fatalf("resolve migrations path: %v", err)
	}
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
		t.Fatalf("connect test db: %v", err)
	}
	db.Exec("DELETE FROM users WHERE email IN ('usera@example.com', 'userb@example.com')")

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}

	router := app.NewRouter(container)
	return router, func() {
		db.Exec("DELETE FROM users WHERE email IN ('usera@example.com', 'userb@example.com')")
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}
}

func doReq(t *testing.T, r http.Handler, method, path string, body any, cookies []*http.Cookie, csrf string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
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

func registerAndLogin(t *testing.T, r http.Handler, name, email string) ([]*http.Cookie, string) {
	t.Helper()
	res := doReq(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": name,
		"email":     email,
		"password":  "StrongPass123",
	}, nil, "")
	if res.Code != http.StatusCreated {
		t.Fatalf("register %s failed: %d %s", email, res.Code, res.Body.String())
	}

	res = doReq(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    email,
		"password": "StrongPass123",
	}, nil, "")
	if res.Code != http.StatusOK {
		t.Fatalf("login %s failed: %d %s", email, res.Code, res.Body.String())
	}

	var csrf string
	for _, c := range res.Result().Cookies() {
		if c.Name == "csrf_token" {
			csrf = c.Value
		}
	}
	return res.Result().Cookies(), csrf
}

func TestApplicationCRUDStatusHistoryAndIsolation(t *testing.T) {
	r, cleanup := setupRouter(t)
	defer cleanup()

	cookiesA, csrfA := registerAndLogin(t, r, "User A", "usera@example.com")
	cookiesB, csrfB := registerAndLogin(t, r, "User B", "userb@example.com")

	// 1. Applied without applied_at -> 422
	res := doReq(t, r, http.MethodPost, "/api/v1/applications", map[string]any{
		"company_name": "GoTo Financial",
		"job_position": "Frontend Engineer",
		"status":       "Applied",
	}, cookiesA, csrfA)
	if res.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 for Applied without applied_at, got %d (%s)", res.Code, res.Body.String())
	}

	// 2. Wishlist without applied_at -> 201
	res = doReq(t, r, http.MethodPost, "/api/v1/applications", map[string]any{
		"company_name":    "GoTo Financial",
		"job_position":    "Frontend Engineer",
		"location":        "Jakarta Selatan",
		"work_location":   "Hybrid",
		"employment_type": "Full-time",
		"status":          "Wishlist",
		"salary":          "Rp15-20 juta",
		"job_url":         "jobstreet",
	}, cookiesA, csrfA)
	if res.Code != http.StatusCreated {
		t.Fatalf("expected 201 for Wishlist, got %d (%s)", res.Code, res.Body.String())
	}

	var createBody struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	if err := json.Unmarshal(res.Body.Bytes(), &createBody); err != nil {
		t.Fatalf("parse create response: %v", err)
	}
	appID := createBody.Data.ID

	// 3. Initial history has previous_status=null, new_status=Wishlist
	res = doReq(t, r, http.MethodGet, "/api/v1/applications/"+appID+"/history", nil, cookiesA, "")
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 for history, got %d", res.Code)
	}
	var histBody struct {
		Data []struct {
			PreviousStatus *string `json:"previous_status"`
			NewStatus      string  `json:"new_status"`
		} `json:"data"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &histBody)
	if len(histBody.Data) != 1 || histBody.Data[0].PreviousStatus != nil || histBody.Data[0].NewStatus != "Wishlist" {
		t.Fatalf("unexpected initial history: %+v", histBody.Data)
	}

	// 4. Transition Wishlist -> Applied without applied_at -> 422
	res = doReq(t, r, http.MethodPatch, "/api/v1/applications/"+appID, map[string]any{
		"status": "Applied",
	}, cookiesA, csrfA)
	if res.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 transitioning to Applied without applied_at, got %d", res.Code)
	}

	// 5. Transition Wishlist -> Applied with applied_at -> 200 + 2 history items
	res = doReq(t, r, http.MethodPatch, "/api/v1/applications/"+appID, map[string]any{
		"status":     "Applied",
		"applied_at": "2026-12-01",
	}, cookiesA, csrfA)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 updating to Applied, got %d (%s)", res.Code, res.Body.String())
	}

	// 6. Partial PATCH salary only -> preserves location & doesn't add duplicate history
	res = doReq(t, r, http.MethodPatch, "/api/v1/applications/"+appID, map[string]any{
		"salary": "Rp18-22 juta",
	}, cookiesA, csrfA)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 on partial patch, got %d", res.Code)
	}

	res = doReq(t, r, http.MethodGet, "/api/v1/applications/"+appID+"/history", nil, cookiesA, "")
	_ = json.Unmarshal(res.Body.Bytes(), &histBody)
	if len(histBody.Data) != 2 || histBody.Data[0].NewStatus != "Applied" || *histBody.Data[0].PreviousStatus != "Wishlist" {
		t.Fatalf("expected 2 history items with latest Wishlist->Applied, got %+v", histBody.Data)
	}

	// 7. Search + multi-filter
	res = doReq(t, r, http.MethodGet, "/api/v1/applications?search=GoTo&status=Applied&work_location=Hybrid&employment_type=Full-time", nil, cookiesA, "")
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 on list, got %d", res.Code)
	}
	var listBody struct {
		Data []any `json:"data"`
		Meta struct {
			Total int64 `json:"total"`
		} `json:"meta"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &listBody)
	if listBody.Meta.Total != 1 || len(listBody.Data) != 1 {
		t.Fatalf("expected 1 filtered application, got total=%d len=%d", listBody.Meta.Total, len(listBody.Data))
	}

	// 8. Data isolation: User B cannot view, patch, or delete User A's application
	if rB := doReq(t, r, http.MethodGet, "/api/v1/applications/"+appID, nil, cookiesB, ""); rB.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for User B reading User A app, got %d", rB.Code)
	}
	if rB := doReq(t, r, http.MethodPatch, "/api/v1/applications/"+appID, map[string]any{"salary": "hack"}, cookiesB, csrfB); rB.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for User B patching User A app, got %d", rB.Code)
	}
	if rB := doReq(t, r, http.MethodDelete, "/api/v1/applications/"+appID, nil, cookiesB, csrfB); rB.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for User B deleting User A app, got %d", rB.Code)
	}

	// 9. Soft delete by User A -> excluded from list & detail
	res = doReq(t, r, http.MethodDelete, "/api/v1/applications/"+appID, nil, cookiesA, csrfA)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 on soft delete, got %d", res.Code)
	}
	if rA := doReq(t, r, http.MethodGet, "/api/v1/applications/"+appID, nil, cookiesA, ""); rA.Code != http.StatusNotFound {
		t.Fatalf("expected 404 after soft delete, got %d", rA.Code)
	}
}
