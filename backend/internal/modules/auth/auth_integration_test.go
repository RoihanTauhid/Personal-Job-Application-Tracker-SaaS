package auth_test

import (
	"bytes"
	"context"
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
	"personal-job-tracker/internal/modules/auth"
	"personal-job-tracker/internal/platform/logger"
)

func setupTestRouter(t *testing.T) (http.Handler, func()) {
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
		DBPassword:         "",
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

	// Clean only records belonging to this test's email pattern
	db.Exec("DELETE FROM users WHERE email IN ('raka@example.com')")

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}

	router := app.NewRouter(container)
	cleanup := func() {
		db.Exec("DELETE FROM users WHERE email IN ('raka@example.com')")
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}
	return router, cleanup
}

func doJSONRequest(t *testing.T, router http.Handler, method, path string, body any, cookies []*http.Cookie, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode json: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "http://localhost:3000")
	for _, c := range cookies {
		req.AddCookie(c)
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	rr := httptest.NewRecorder()
	router.ServeHTTP(rr, req)
	return rr
}

func findCookie(cookies []*http.Cookie, name string) *http.Cookie {
	for _, c := range cookies {
		if c.Name == name {
			return c
		}
	}
	return nil
}

func TestAuthFlowAndRefreshRotation(t *testing.T) {
	router, cleanup := setupTestRouter(t)
	defer cleanup()

	// 1. Register validation error -> 422
	res := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "A",
		"email":     "not-an-email",
		"password":  "123",
	}, nil, nil)
	if res.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 on invalid register, got %d (%s)", res.Code, res.Body.String())
	}

	// 2. Register success -> 201
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Raka Pratama",
		"email":     "Raka@Example.com",
		"password":  "StrongPass123",
	}, nil, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("expected 201 on register, got %d (%s)", res.Code, res.Body.String())
	}

	// 3. Duplicate email -> 409
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Raka Two",
		"email":     "raka@example.com",
		"password":  "StrongPass123",
	}, nil, nil)
	if res.Code != http.StatusConflict {
		t.Fatalf("expected 409 on duplicate email, got %d (%s)", res.Code, res.Body.String())
	}

	// 4. Login wrong password -> 401
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "raka@example.com",
		"password": "WrongPassword",
	}, nil, nil)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 on bad password, got %d", res.Code)
	}

	// 5. Login success -> 200 + HttpOnly cookies + CSRF cookie
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "raka@example.com",
		"password": "StrongPass123",
	}, nil, nil)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 on login, got %d (%s)", res.Code, res.Body.String())
	}

	cookies := res.Result().Cookies()
	accessCookie := findCookie(cookies, "access_token")
	refreshCookie := findCookie(cookies, "refresh_token")
	csrfCookie := findCookie(cookies, "csrf_token")
	if accessCookie == nil || !accessCookie.HttpOnly {
		t.Fatal("expected HttpOnly access_token cookie")
	}
	if refreshCookie == nil || !refreshCookie.HttpOnly {
		t.Fatal("expected HttpOnly refresh_token cookie")
	}
	if csrfCookie == nil || csrfCookie.Value == "" {
		t.Fatal("expected csrf_token cookie")
	}

	// 6. Unauthenticated GET /users/me -> 401
	res = doJSONRequest(t, router, http.MethodGet, "/api/v1/users/me", nil, nil, nil)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without cookie, got %d", res.Code)
	}

	// 7. Authenticated GET /users/me -> 200
	res = doJSONRequest(t, router, http.MethodGet, "/api/v1/users/me", nil, []*http.Cookie{accessCookie}, nil)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 with access cookie, got %d (%s)", res.Code, res.Body.String())
	}

	// 8. Refresh without CSRF header -> 403
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/refresh", nil, []*http.Cookie{refreshCookie, csrfCookie}, nil)
	if res.Code != http.StatusForbidden {
		t.Fatalf("expected 403 when CSRF header missing, got %d", res.Code)
	}

	// 9. Refresh with valid CSRF header -> 200 + rotated tokens
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/refresh", nil,
		[]*http.Cookie{refreshCookie, csrfCookie},
		map[string]string{"X-CSRF-Token": csrfCookie.Value},
	)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 on refresh, got %d (%s)", res.Code, res.Body.String())
	}
	rotatedCookies := res.Result().Cookies()
	newRefreshCookie := findCookie(rotatedCookies, "refresh_token")
	newCsrfCookie := findCookie(rotatedCookies, "csrf_token")
	if newRefreshCookie == nil || newRefreshCookie.Value == refreshCookie.Value {
		t.Fatal("expected refresh token rotation to issue a new refresh_token")
	}

	// 10. Reuse of old refresh token -> 401 + revokes all user sessions
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/refresh", nil,
		[]*http.Cookie{refreshCookie, newCsrfCookie},
		map[string]string{"X-CSRF-Token": newCsrfCookie.Value},
	)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 on refresh token reuse, got %d", res.Code)
	}

	// Because reuse was detected, even the rotated token is now revoked -> 401
	res = doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/refresh", nil,
		[]*http.Cookie{newRefreshCookie, newCsrfCookie},
		map[string]string{"X-CSRF-Token": newCsrfCookie.Value},
	)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after reuse revoked all tokens, got %d", res.Code)
	}
}

type captureMailer struct {
	lastEmail string
	lastCode  string
}

func (m *captureMailer) SendVerificationOTP(_ context.Context, toEmail, _ string, code string, _ int) error {
	m.lastEmail = toEmail
	m.lastCode = code
	return nil
}

func TestEmailOTPVerificationFlow(t *testing.T) {
	dbUser := os.Getenv("TEST_DB_USER")
	if dbUser == "" {
		dbUser = "roii"
	}

	cfg := &config.Config{
		AppEnv:                    "test",
		AppPort:                   "8080",
		DBHost:                    "localhost",
		DBPort:                    "5432",
		DBUser:                    dbUser,
		DBName:                    "personal_job_tracker_test",
		DBSSLMode:                 "disable",
		JWTAccessSecret:           "test-access-secret-key-32-chars-min",
		JWTRefreshSecret:          "test-refresh-secret-key-32-chars-min",
		JWTAccessTTL:              15 * time.Minute,
		JWTRefreshTTL:             7 * 24 * time.Hour,
		CookieSameSite:            "lax",
		FrontendURL:               "http://localhost:3000",
		StoragePath:               t.TempDir(),
		TrashRetentionDays:        30,
		TrashCleanupCron:          "0 2 * * *",
		EmailVerificationRequired: true,
		OTPTTLMinutes:             10,
	}

	absMigrations, _ := filepath.Abs("../../../migrations")
	m, _ := migrate.New("file://"+absMigrations, cfg.MigrationURL())
	if m != nil {
		_ = m.Up()
		_, _ = m.Close()
	}

	db, err := database.NewPostgres(cfg)
	if err != nil {
		t.Fatalf("connect test db: %v", err)
	}

	testEmail := "otp-user@example.com"
	db.Exec("DELETE FROM users WHERE email = ?", testEmail)
	defer func() {
		db.Exec("DELETE FROM users WHERE email = ?", testEmail)
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}()

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}
	mailerMock := &captureMailer{}
	authRepo := auth.NewRepository(db)
	authSvc := auth.NewService(authRepo, cfg, mailerMock)
	container.AuthHandler = auth.NewHandler(authSvc, cfg)

	router := app.NewRouter(container)

	// 1. Register sends OTP and returns requires_verification=true
	regRes := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "OTP User",
		"email":     testEmail,
		"password":  "StrongPass123",
	}, nil, nil)
	if regRes.Code != http.StatusCreated {
		t.Fatalf("expected 201 on register, got %d (%s)", regRes.Code, regRes.Body.String())
	}
	if !strings.Contains(regRes.Body.String(), `"requires_verification":true`) {
		t.Fatalf("expected requires_verification=true, got %s", regRes.Body.String())
	}
	if len(mailerMock.lastCode) != 6 || mailerMock.lastEmail != testEmail {
		t.Fatalf("expected 6-digit OTP sent to %s, got code=%q email=%q", testEmail, mailerMock.lastCode, mailerMock.lastEmail)
	}

	// 2. Login before OTP verification -> 403 EMAIL_NOT_VERIFIED
	loginBlocked := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    testEmail,
		"password": "StrongPass123",
	}, nil, nil)
	if loginBlocked.Code != http.StatusForbidden || !strings.Contains(loginBlocked.Body.String(), "EMAIL_NOT_VERIFIED") {
		t.Fatalf("expected 403 EMAIL_NOT_VERIFIED, got %d (%s)", loginBlocked.Code, loginBlocked.Body.String())
	}

	// 3. Resend OTP immediately -> 429 cooldown enforced
	resendCooldown := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/resend-otp", map[string]string{
		"email": testEmail,
	}, nil, nil)
	if resendCooldown.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 on immediate resend-otp, got %d (%s)", resendCooldown.Code, resendCooldown.Body.String())
	}

	// 4. Wrong OTP -> 400
	wrongOTP := "000000"
	if mailerMock.lastCode == wrongOTP {
		wrongOTP = "111111"
	}
	wrongRes := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/verify-otp", map[string]string{
		"email": testEmail,
		"code":  wrongOTP,
	}, nil, nil)
	if wrongRes.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 on wrong OTP, got %d (%s)", wrongRes.Code, wrongRes.Body.String())
	}

	// 5. Valid OTP -> 200 and then login succeeds
	verifyRes := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/verify-otp", map[string]string{
		"email": testEmail,
		"code":  mailerMock.lastCode,
	}, nil, nil)
	if verifyRes.Code != http.StatusOK {
		t.Fatalf("expected 200 on valid OTP, got %d (%s)", verifyRes.Code, verifyRes.Body.String())
	}

	loginOK := doJSONRequest(t, router, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    testEmail,
		"password": "StrongPass123",
	}, nil, nil)
	if loginOK.Code != http.StatusOK {
		t.Fatalf("expected 200 on login after OTP verification, got %d (%s)", loginOK.Code, loginOK.Body.String())
	}
}
