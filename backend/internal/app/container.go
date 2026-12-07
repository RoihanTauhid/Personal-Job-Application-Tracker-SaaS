package app

import (
	"context"
	"log/slog"

	"gorm.io/gorm"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/modules/admin"
	"personal-job-tracker/internal/modules/applications"
	"personal-job-tracker/internal/modules/auth"
	"personal-job-tracker/internal/modules/cvs"
	"personal-job-tracker/internal/modules/dashboard"
	"personal-job-tracker/internal/modules/features"
	"personal-job-tracker/internal/modules/plans"
	"personal-job-tracker/internal/modules/users"
	"personal-job-tracker/internal/platform/mailer"
	"personal-job-tracker/internal/platform/scheduler"
	"personal-job-tracker/internal/platform/storage"
)

// Container wires shared infrastructure dependencies and module handlers.
type Container struct {
	Config              *config.Config
	DB                  *gorm.DB
	Logger              *slog.Logger
	Storage             storage.Storage
	Scheduler           *scheduler.Scheduler
	AuthHandler         *auth.Handler
	UsersHandler        *users.Handler
	ApplicationsHandler *applications.Handler
	ApplicationsService applications.Service
	CVsHandler          *cvs.Handler
	DashboardHandler    *dashboard.Handler
	PlansHandler        *plans.Handler
	FeaturesHandler     *features.Handler
	AdminHandler        *admin.Handler
}

// NewContainer initializes infrastructure and application modules.
func NewContainer(cfg *config.Config, db *gorm.DB, log *slog.Logger) (*Container, error) {
	store, err := storage.NewLocalStorage(cfg.StoragePath)
	if err != nil {
		return nil, err
	}

	sched := scheduler.New(log)
	mail := mailer.NewMailer(cfg, log)

	authRepo := auth.NewRepository(db)
	authSvc := auth.NewService(authRepo, cfg, mail)
	authHandler := auth.NewHandler(authSvc, cfg)

	usersRepo := users.NewRepository(db)
	usersSvc := users.NewService(usersRepo, store, log)
	usersHandler := users.NewHandler(usersSvc, cfg)

	appsRepo := applications.NewRepository(db)
	appsSvc := applications.NewService(appsRepo, cfg.TrashRetentionDays)
	appsHandler := applications.NewHandler(appsSvc)

	cvsRepo := cvs.NewRepository(db)
	cvsSvc := cvs.NewService(cvsRepo, store, log)
	cvsHandler := cvs.NewHandler(cvsSvc)

	dashRepo := dashboard.NewRepository(db)
	dashSvc := dashboard.NewService(dashRepo)
	dashHandler := dashboard.NewHandler(dashSvc)

	plansSvc := plans.NewService(db)
	plansHandler := plans.NewHandler(plansSvc)

	featuresSvc := features.NewService(db)
	featuresHandler := features.NewHandler(featuresSvc)

	adminSvc := admin.NewService(db, store, log)
	adminHandler := admin.NewHandler(adminSvc)

	if err := sched.Register(scheduler.Job{
		Name: "trash_retention_cleanup",
		Spec: cfg.TrashCleanupCron,
		Run: func(ctx context.Context) error {
			deleted, err := appsSvc.PurgeExpiredTrash(ctx, cfg.TrashRetentionDays)
			if err != nil {
				return err
			}
			log.Info("trash retention purge finished", "purged_count", deleted)
			return nil
		},
	}); err != nil {
		return nil, err
	}

	return &Container{
		Config:              cfg,
		DB:                  db,
		Logger:              log,
		Storage:             store,
		Scheduler:           sched,
		AuthHandler:         authHandler,
		UsersHandler:        usersHandler,
		ApplicationsHandler: appsHandler,
		ApplicationsService: appsSvc,
		CVsHandler:          cvsHandler,
		DashboardHandler:    dashHandler,
		PlansHandler:        plansHandler,
		FeaturesHandler:     featuresHandler,
		AdminHandler:        adminHandler,
	}, nil
}
