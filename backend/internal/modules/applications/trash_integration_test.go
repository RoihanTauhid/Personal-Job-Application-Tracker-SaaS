package applications_test

import (
	"context"
	"encoding/json"
	"net/http"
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

func TestTrashRestorePermanentDeleteAndSchedulerPurge(t *testing.T) {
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
	db.Exec("DELETE FROM users WHERE email = 'trashuser@example.com'")
	defer func() {
		db.Exec("DELETE FROM users WHERE email = 'trashuser@example.com'")
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	}()

	container, err := app.NewContainer(cfg, db, logger.New("test"))
	if err != nil {
		t.Fatalf("new container: %v", err)
	}
	r := app.NewRouter(container)

	cookies, csrf := registerAndLogin(t, r, "Trash User", "trashuser@example.com")

	// Create 3 apps
	createApp := func(company string) string {
		res := doReq(t, r, http.MethodPost, "/api/v1/applications", map[string]any{
			"company_name": company,
			"job_position": "Developer",
			"status":       "Wishlist",
		}, cookies, csrf)
		if res.Code != http.StatusCreated {
			t.Fatalf("create failed: %d %s", res.Code, res.Body.String())
		}
		var out struct {
			Data struct {
				ID string `json:"id"`
			} `json:"data"`
		}
		_ = json.Unmarshal(res.Body.Bytes(), &out)
		return out.Data.ID
	}

	restoreID := createApp("RestoreCorp")
	permID := createApp("PermCorp")
	expiredID := createApp("ExpiredCorp")

	// Soft delete all 3
	for _, id := range []string{restoreID, permID, expiredID} {
		res := doReq(t, r, http.MethodDelete, "/api/v1/applications/"+id, nil, cookies, csrf)
		if res.Code != http.StatusOK {
			t.Fatalf("soft delete failed: %d", res.Code)
		}
	}

	// List trash -> 3 items
	trashRes := doReq(t, r, http.MethodGet, "/api/v1/applications/trash", nil, cookies, "")
	if trashRes.Code != http.StatusOK {
		t.Fatalf("list trash failed: %d %s", trashRes.Code, trashRes.Body.String())
	}
	var trashBody struct {
		Data []struct {
			ID string `json:"id"`
		} `json:"data"`
		Meta struct {
			Total int64 `json:"total"`
		} `json:"meta"`
	}
	_ = json.Unmarshal(trashRes.Body.Bytes(), &trashBody)
	if trashBody.Meta.Total != 3 {
		t.Fatalf("expected 3 items in trash, got %d", trashBody.Meta.Total)
	}

	// Restore RestoreCorp -> succeeds & history still intact
	res := doReq(t, r, http.MethodPost, "/api/v1/applications/"+restoreID+"/restore", nil, cookies, csrf)
	if res.Code != http.StatusOK {
		t.Fatalf("restore failed: %d %s", res.Code, res.Body.String())
	}
	detailRes := doReq(t, r, http.MethodGet, "/api/v1/applications/"+restoreID, nil, cookies, "")
	if detailRes.Code != http.StatusOK {
		t.Fatalf("expected restored app accessible, got %d", detailRes.Code)
	}

	// Permanent delete PermCorp -> gone from DB
	res = doReq(t, r, http.MethodDelete, "/api/v1/applications/"+permID+"/permanent", nil, cookies, csrf)
	if res.Code != http.StatusOK {
		t.Fatalf("permanent delete failed: %d %s", res.Code, res.Body.String())
	}

	// Age ExpiredCorp to 31 days ago and run PurgeExpiredTrash twice (idempotency check)
	oldTime := time.Now().UTC().Add(-31 * 24 * time.Hour)
	db.Exec("UPDATE applications SET deleted_at = ? WHERE id = ?", oldTime, expiredID)

	// Attempting restore on expired item -> 400
	res = doReq(t, r, http.MethodPost, "/api/v1/applications/"+expiredID+"/restore", nil, cookies, csrf)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 restoring expired item, got %d", res.Code)
	}

	purged, err := container.ApplicationsService.PurgeExpiredTrash(context.Background(), 30)
	if err != nil || purged != 1 {
		t.Fatalf("expected 1 purged item, got %d err=%v", purged, err)
	}
	purgedAgain, err := container.ApplicationsService.PurgeExpiredTrash(context.Background(), 30)
	if err != nil || purgedAgain != 0 {
		t.Fatalf("expected 0 purged on idempotent rerun, got %d err=%v", purgedAgain, err)
	}

	// Active restored app is untouched
	if check := doReq(t, r, http.MethodGet, "/api/v1/applications/"+restoreID, nil, cookies, ""); check.Code != http.StatusOK {
		t.Fatalf("expected active restored app untouched, got %d", check.Code)
	}
}
