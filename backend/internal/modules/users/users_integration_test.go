package users_test

import (
	"bytes"
	"encoding/json"
	"mime/multipart"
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

func TestProfileUpdateChangePasswordAndAccountDeletion(t *testing.T) {
	dbUser := os.Getenv("TEST_DB_USER")
	if dbUser == "" {
		dbUser = "roii"
	}
	storageDir := t.TempDir()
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
		StoragePath:        storageDir,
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
	db.Exec("DELETE FROM users WHERE email = 'acctdel@example.com'")
	defer func() {
		db.Exec("DELETE FROM users WHERE email = 'acctdel@example.com'")
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}()

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}
	r := app.NewRouter(container)

	regRes := doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": "Account User",
		"email":     "acctdel@example.com",
		"password":  "OldPassword123",
	}, nil, "")
	if regRes.Code != http.StatusCreated {
		t.Fatalf("register failed: %d", regRes.Code)
	}
	var regBody struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	_ = json.Unmarshal(regRes.Body.Bytes(), &regBody)
	userID := regBody.Data.ID

	loginRes := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "acctdel@example.com",
		"password": "OldPassword123",
	}, nil, "")
	cookies := loginRes.Result().Cookies()
	var csrf string
	for _, c := range cookies {
		if c.Name == "csrf_token" {
			csrf = c.Value
		}
	}

	// 1. Update profile
	patchRes := doJSON(t, r, http.MethodPatch, "/api/v1/users/me", map[string]string{
		"full_name": "Updated Name",
	}, cookies, csrf)
	if patchRes.Code != http.StatusOK {
		t.Fatalf("update profile failed: %d %s", patchRes.Code, patchRes.Body.String())
	}

	// 2. Upload a CV and create a linked application
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	_ = mw.WriteField("label", "My CV")
	part, _ := mw.CreateFormFile("file", "cv.pdf")
	_, _ = part.Write([]byte("%PDF-1.4\n%%EOF"))
	_ = mw.Close()
	upReq := httptest.NewRequest(http.MethodPost, "/api/v1/cvs", &buf)
	upReq.Header.Set("Content-Type", mw.FormDataContentType())
	upReq.Header.Set("Origin", "http://localhost:3000")
	upReq.Header.Set("X-CSRF-Token", csrf)
	for _, c := range cookies {
		upReq.AddCookie(c)
	}
	upRR := httptest.NewRecorder()
	r.ServeHTTP(upRR, upReq)
	if upRR.Code != http.StatusCreated {
		t.Fatalf("upload cv failed: %d", upRR.Code)
	}
	var cvOut struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	_ = json.Unmarshal(upRR.Body.Bytes(), &cvOut)

	appRes := doJSON(t, r, http.MethodPost, "/api/v1/applications", map[string]any{
		"company_name": "Acme",
		"job_position": "SWE",
		"status":       "Applied",
		"applied_at":   "2026-12-01",
		"cv_id":        cvOut.Data.ID,
	}, cookies, csrf)
	if appRes.Code != http.StatusCreated {
		t.Fatalf("create app failed: %d", appRes.Code)
	}

	// 3. Change password (wrong current -> 422, valid -> 200)
	badPw := doJSON(t, r, http.MethodPatch, "/api/v1/users/me/password", map[string]string{
		"current_password": "WrongPassword",
		"new_password":     "NewPassword123",
	}, cookies, csrf)
	if badPw.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 on wrong current password, got %d", badPw.Code)
	}

	okPw := doJSON(t, r, http.MethodPatch, "/api/v1/users/me/password", map[string]string{
		"current_password": "OldPassword123",
		"new_password":     "NewPassword123",
	}, cookies, csrf)
	if okPw.Code != http.StatusOK {
		t.Fatalf("change password failed: %d %s", okPw.Code, okPw.Body.String())
	}

	// 4. Delete account without confirmation="DELETE" -> 422
	badDel := doJSON(t, r, http.MethodDelete, "/api/v1/users/me", map[string]string{
		"confirmation": "WRONG",
	}, cookies, csrf)
	if badDel.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 on wrong confirmation, got %d", badDel.Code)
	}

	// 5. Delete account with confirmation="DELETE" -> 200 + removes DB rows and CV directory
	okDel := doJSON(t, r, http.MethodDelete, "/api/v1/users/me", map[string]string{
		"confirmation": "DELETE",
	}, cookies, csrf)
	if okDel.Code != http.StatusOK {
		t.Fatalf("delete account failed: %d %s", okDel.Code, okDel.Body.String())
	}

	userDir := filepath.Join(storageDir, userID)
	if _, err := os.Stat(userDir); !os.IsNotExist(err) {
		t.Fatalf("expected user CV directory %s to be removed, stat err=%v", userDir, err)
	}

	// Login after delete -> 401
	relogin := doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "acctdel@example.com",
		"password": "NewPassword123",
	}, nil, "")
	if relogin.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 logging into deleted account, got %d", relogin.Code)
	}
}
