package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"personal-job-tracker/internal/app"
	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/database"
	"personal-job-tracker/internal/platform/logger"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("failed to load configuration: %v", err)
	}

	appLog := logger.New(cfg.AppEnv)

	db, err := database.NewPostgres(cfg)
	if err != nil {
		appLog.Error("failed to initialize database", "error", err)
		os.Exit(1)
	}

	container, err := app.NewContainer(cfg, db, appLog)
	if err != nil {
		appLog.Error("failed to initialize application container", "error", err)
		os.Exit(1)
	}

	container.Scheduler.Start()
	defer container.Scheduler.Stop()

	router := app.NewRouter(container)

	srv := &http.Server{
		Addr:              ":" + cfg.AppPort,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		appLog.Info("starting API server", "port", cfg.AppPort, "env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			appLog.Error("server error", "error", err)
			os.Exit(1)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	appLog.Info("shutting down API server")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		appLog.Error("forced server shutdown", "error", err)
	}

	if sqlDB, err := db.DB(); err == nil {
		_ = sqlDB.Close()
	}
	appLog.Info("server exited cleanly")
}
