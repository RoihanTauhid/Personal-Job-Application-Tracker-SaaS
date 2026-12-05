package admin_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"

	"personal-job-tracker/internal/app"
	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/database"
	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/platform/logger"
)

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

func extractCSRF(cookies []*http.Cookie) string {
	for _, c := range cookies {
		if c.Name == "csrf_token" {
			return c.Value
		}
	}
	return ""
}

func TestRBACAdminPanelAndFeatureGating(t *testing.T) {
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
	m, _ := migrate.New("file://"+absMigrations, cfg.MigrationURL())
	if m != nil {
		_ = m.Up()
		_, _ = m.Close()
	}

	db, err := database.NewPostgres(cfg)
	if err != nil {
		t.Fatalf("connect db: %v", err)
	}

	userEmail := "rbac-user@example.com"
	proEmail := "rbac-pro@example.com"
	adminEmail := "rbac-admin@example.com"

	cleanup := func() {
		db.Exec("UPDATE feature_definitions SET availability_status = 'Under Development' WHERE code = 'interview_calendar'")
		db.Exec("DELETE FROM users WHERE email IN (?, ?, ?)", userEmail, proEmail, adminEmail)
	}
	cleanup()
	defer func() {
		cleanup()
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}()

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}
	r := app.NewRouter(container)

	// 1. Public plans endpoint returns seeded Free and Pro plans.
	plansRes := doJSON(t, r, http.MethodGet, "/api/v1/plans", nil, nil, "")
	if plansRes.Code != http.StatusOK {
		t.Fatalf("GET /plans status=%d body=%s", plansRes.Code, plansRes.Body.String())
	}
	if !strings.Contains(plansRes.Body.String(), `"code":"free"`) || !strings.Contains(plansRes.Body.String(), `"code":"pro"`) {
		t.Fatalf("expected free and pro plans in public response: %s", plansRes.Body.String())
	}

	// 2. Public registration cannot specify role=admin.
	regUser := doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Normal User",
		"email":     userEmail,
		"password":  "Password123!",
		"role":      "admin",
	}, nil, "")
	if regUser.Code != http.StatusCreated {
		t.Fatalf("register normal user status=%d body=%s", regUser.Code, regUser.Body.String())
	}
	if !strings.Contains(regUser.Body.String(), `"role":"user"`) {
		t.Fatalf("expected role=user on public register, got: %s", regUser.Body.String())
	}

	loginUser := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    userEmail,
		"password": "Password123!",
	}, nil, "")
	if loginUser.Code != http.StatusOK {
		t.Fatalf("login user status=%d", loginUser.Code)
	}
	userCookies := loginUser.Result().Cookies()
	userCSRF := extractCSRF(userCookies)

	// Normal user is denied access to /admin/* routes.
	if res := doJSON(t, r, http.MethodGet, "/api/v1/admin/dashboard", nil, userCookies, ""); res.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for normal user on admin dashboard, got %d", res.Code)
	}
	if res := doJSON(t, r, http.MethodPatch, "/api/v1/admin/features/interview_calendar", map[string]string{
		"availability_status": "Active",
	}, userCookies, userCSRF); res.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for normal user mutating features, got %d", res.Code)
	}

	// Free user gets 503 FEATURE_UNAVAILABLE on Under Development roadmap endpoints.
	if res := doJSON(t, r, http.MethodGet, "/api/v1/ai/smart-import", nil, userCookies, ""); res.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 FEATURE_UNAVAILABLE on ai/smart-import, got %d body=%s", res.Code, res.Body.String())
	}

	// Register a second user for Pro testing and a third user promoted to Admin.
	_ = doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Pro User",
		"email":     proEmail,
		"password":  "Password123!",
	}, nil, "")
	_ = doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Admin User",
		"email":     adminEmail,
		"password":  "Password123!",
	}, nil, "")

	var proUser models.User
	db.Where("email = ?", proEmail).First(&proUser)
	var proPlan models.Plan
	db.Where("code = 'pro'").First(&proPlan)
	db.Model(&models.Subscription{}).Where("user_id = ?", proUser.ID).Update("plan_id", proPlan.ID)

	db.Model(&models.User{}).Where("email = ?", adminEmail).Update("role", models.RoleAdmin)

	loginPro := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    proEmail,
		"password": "Password123!",
	}, nil, "")
	proCookies := loginPro.Result().Cookies()

	loginAdmin := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    adminEmail,
		"password": "Password123!",
	}, nil, "")
	if loginAdmin.Code != http.StatusOK {
		t.Fatalf("login admin status=%d", loginAdmin.Code)
	}
	adminCookies := loginAdmin.Result().Cookies()
	adminCSRF := extractCSRF(adminCookies)

	// 3. Even Pro user receives 503 while ai_smart_import & interview_calendar are Under Development.
	if res := doJSON(t, r, http.MethodGet, "/api/v1/calendar/events", nil, proCookies, ""); res.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 for Pro user on Under Development calendar, got %d", res.Code)
	}

	// 4. Admin can view dashboard, users, and toggle feature to Active.
	dashRes := doJSON(t, r, http.MethodGet, "/api/v1/admin/dashboard", nil, adminCookies, "")
	if dashRes.Code != http.StatusOK {
		t.Fatalf("admin dashboard status=%d body=%s", dashRes.Code, dashRes.Body.String())
	}

	toggleRes := doJSON(t, r, http.MethodPatch, "/api/v1/admin/features/interview_calendar", map[string]any{
		"availability_status": "Active",
	}, adminCookies, adminCSRF)
	if toggleRes.Code != http.StatusOK {
		t.Fatalf("admin toggle feature status=%d body=%s", toggleRes.Code, toggleRes.Body.String())
	}

	// Once Active, Pro user succeeds (200) while Free user receives 403 PLAN_UPGRADE_REQUIRED.
	if res := doJSON(t, r, http.MethodGet, "/api/v1/calendar/events", nil, proCookies, ""); res.Code != http.StatusOK {
		t.Fatalf("expected 200 for Pro user on Active interview_calendar, got %d body=%s", res.Code, res.Body.String())
	}
	freeCal := doJSON(t, r, http.MethodGet, "/api/v1/calendar/events", nil, userCookies, "")
	if freeCal.Code != http.StatusForbidden || !strings.Contains(freeCal.Body.String(), "PLAN_UPGRADE_REQUIRED") {
		t.Fatalf("expected 403 PLAN_UPGRADE_REQUIRED for Free user, got %d body=%s", freeCal.Code, freeCal.Body.String())
	}

	// 5. Admin suspends normal user -> user receives 403 on /users/me and /auth/login, then reactivates.
	var normalUser models.User
	db.Where("email = ?", userEmail).First(&normalUser)

	suspRes := doJSON(t, r, http.MethodPatch, "/api/v1/admin/users/"+normalUser.ID.String()+"/status", map[string]string{
		"account_status":   "suspended",
		"suspended_reason": "Uji penonaktifan akun",
	}, adminCookies, adminCSRF)
	if suspRes.Code != http.StatusOK {
		t.Fatalf("suspend user status=%d body=%s", suspRes.Code, suspRes.Body.String())
	}

	if res := doJSON(t, r, http.MethodGet, "/api/v1/users/me", nil, userCookies, ""); res.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for suspended user on /users/me, got %d", res.Code)
	}
	if res := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    userEmail,
		"password": "Password123!",
	}, nil, ""); res.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for suspended user login, got %d", res.Code)
	}

	reactRes := doJSON(t, r, http.MethodPatch, "/api/v1/admin/users/"+normalUser.ID.String()+"/status", map[string]string{
		"account_status": "active",
	}, adminCookies, adminCSRF)
	if reactRes.Code != http.StatusOK {
		t.Fatalf("reactivate user status=%d body=%s", reactRes.Code, reactRes.Body.String())
	}

	// 6. Verify admin_activity_logs recorded mutations.
	logsRes := doJSON(t, r, http.MethodGet, "/api/v1/admin/activity-logs", nil, adminCookies, "")
	if logsRes.Code != http.StatusOK {
		t.Fatalf("activity logs status=%d", logsRes.Code)
	}
	if !strings.Contains(logsRes.Body.String(), "update_feature_status") || !strings.Contains(logsRes.Body.String(), "update_user_status") {
		t.Fatalf("expected audit log actions in response: %s", logsRes.Body.String())
	}
}
