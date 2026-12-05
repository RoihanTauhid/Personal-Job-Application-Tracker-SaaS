package cvs_test

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"mime/multipart"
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
	"personal-job-tracker/internal/platform/logger"
)

func setupRouter(t *testing.T) (http.Handler, string, func()) {
	t.Helper()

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

	absMigrations, err := filepath.Abs("../../../migrations")
	if err != nil {
		t.Fatalf("resolve migrations: %v", err)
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
		t.Fatalf("connect db: %v", err)
	}
	db.Exec("DELETE FROM users WHERE email IN ('cvowner@example.com', 'cvother@example.com')")

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}

	return app.NewRouter(container), storageDir, func() {
		db.Exec("DELETE FROM users WHERE email IN ('cvowner@example.com', 'cvother@example.com')")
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

func doMultipartUpload(t *testing.T, r http.Handler, label, filename string, fileBytes []byte, cookies []*http.Cookie, csrf string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)
	_ = writer.WriteField("label", label)
	part, err := writer.CreateFormFile("file", filename)
	if err != nil {
		t.Fatalf("create form file: %v", err)
	}
	_, _ = part.Write(fileBytes)
	_ = writer.Close()

	req := httptest.NewRequest(http.MethodPost, "/api/v1/cvs", &buf)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	req.Header.Set("Origin", "http://localhost:3000")
	req.Header.Set("X-CSRF-Token", csrf)
	for _, c := range cookies {
		req.AddCookie(c)
	}
	rr := httptest.NewRecorder()
	r.ServeHTTP(rr, req)
	return rr
}

func registerAndLogin(t *testing.T, r http.Handler, name, email string) ([]*http.Cookie, string) {
	t.Helper()
	res := doJSON(t, r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"full_name": name,
		"email":     email,
		"password":  "StrongPass123",
	}, nil, "")
	if res.Code != http.StatusCreated {
		t.Fatalf("register failed: %d %s", res.Code, res.Body.String())
	}
	res = doJSON(t, r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    email,
		"password": "StrongPass123",
	}, nil, "")
	if res.Code != http.StatusOK {
		t.Fatalf("login failed: %d %s", res.Code, res.Body.String())
	}
	var csrf string
	for _, c := range res.Result().Cookies() {
		if c.Name == "csrf_token" {
			csrf = c.Value
		}
	}
	return res.Result().Cookies(), csrf
}

func buildValidDocxBytes(t *testing.T) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	f1, _ := zw.Create("[Content_Types].xml")
	_, _ = f1.Write([]byte("<Types></Types>"))
	f2, _ := zw.Create("word/document.xml")
	_, _ = f2.Write([]byte("<document></document>"))
	_ = zw.Close()
	return buf.Bytes()
}

func TestCVUploadValidationDownloadAndSnapshotOnDelete(t *testing.T) {
	r, _, cleanup := setupRouter(t)
	defer cleanup()

	cookiesOwner, csrfOwner := registerAndLogin(t, r, "CV Owner", "cvowner@example.com")
	cookiesOther, _ := registerAndLogin(t, r, "CV Other", "cvother@example.com")

	// 1. Spoofed PDF signature -> 415
	res := doMultipartUpload(t, r, "Fake PDF", "malware.pdf", []byte("not-a-real-pdf"), cookiesOwner, csrfOwner)
	if res.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("expected 415 for fake pdf, got %d (%s)", res.Code, res.Body.String())
	}

	// 2. Oversized PDF (> 5 MB) -> 413
	oversized := append([]byte("%PDF-1.4\n"), bytes.Repeat([]byte("A"), 5*1024*1024+100)...)
	res = doMultipartUpload(t, r, "Too Big", "big.pdf", oversized, cookiesOwner, csrfOwner)
	if res.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 for >5MB file, got %d (%s)", res.Code, res.Body.String())
	}

	// 3. Valid DOCX -> 201
	docxRes := doMultipartUpload(t, r, "CV Backend Go", "backend.docx", buildValidDocxBytes(t), cookiesOwner, csrfOwner)
	if docxRes.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid docx, got %d (%s)", docxRes.Code, docxRes.Body.String())
	}

	// 4. Valid PDF -> 201 and storage_path is NOT exposed
	pdfBytes := []byte("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF")
	res = doMultipartUpload(t, r, "CV Frontend v1", "resume.pdf", pdfBytes, cookiesOwner, csrfOwner)
	if res.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid pdf, got %d (%s)", res.Code, res.Body.String())
	}
	if strings.Contains(res.Body.String(), "storage_path") {
		t.Fatal("response must never expose storage_path")
	}

	var uploadBody struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &uploadBody)
	cvID := uploadBody.Data.ID

	// 5. Link CV to application
	appRes := doJSON(t, r, http.MethodPost, "/api/v1/applications", map[string]any{
		"company_name": "Xendit",
		"job_position": "Frontend Engineer",
		"status":       "Applied",
		"applied_at":   "2026-12-01",
		"cv_id":        cvID,
	}, cookiesOwner, csrfOwner)
	if appRes.Code != http.StatusCreated {
		t.Fatalf("expected 201 creating app with cv, got %d (%s)", appRes.Code, appRes.Body.String())
	}
	var appCreated struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	_ = json.Unmarshal(appRes.Body.Bytes(), &appCreated)
	appID := appCreated.Data.ID

	// 6. Owner can download binary; other user gets 404
	dlOwner := doJSON(t, r, http.MethodGet, "/api/v1/cvs/"+cvID+"/download", nil, cookiesOwner, "")
	if dlOwner.Code != http.StatusOK || !bytes.Equal(dlOwner.Body.Bytes(), pdfBytes) {
		t.Fatalf("expected owner download 200 with exact bytes, got %d", dlOwner.Code)
	}
	dlOther := doJSON(t, r, http.MethodGet, "/api/v1/cvs/"+cvID+"/download", nil, cookiesOther, "")
	if dlOther.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for other user downloading CV, got %d", dlOther.Code)
	}

	// 7. Delete CV -> clears cv_id, keeps cv_name_snapshot on application, removes file
	delRes := doJSON(t, r, http.MethodDelete, "/api/v1/cvs/"+cvID, nil, cookiesOwner, csrfOwner)
	if delRes.Code != http.StatusOK {
		t.Fatalf("expected 200 deleting CV, got %d (%s)", delRes.Code, delRes.Body.String())
	}

	detailRes := doJSON(t, r, http.MethodGet, "/api/v1/applications/"+appID, nil, cookiesOwner, "")
	if detailRes.Code != http.StatusOK {
		t.Fatalf("expected application to survive CV deletion, got %d", detailRes.Code)
	}
	var detail struct {
		Data struct {
			CVID           *string `json:"cv_id"`
			CVNameSnapshot *string `json:"cv_name_snapshot"`
		} `json:"data"`
	}
	_ = json.Unmarshal(detailRes.Body.Bytes(), &detail)
	if detail.Data.CVID != nil {
		t.Fatalf("expected cv_id to be nil after CV delete, got %v", *detail.Data.CVID)
	}
	if detail.Data.CVNameSnapshot == nil || *detail.Data.CVNameSnapshot != "CV Frontend v1" {
		t.Fatalf("expected cv_name_snapshot='CV Frontend v1', got %v", detail.Data.CVNameSnapshot)
	}
}
