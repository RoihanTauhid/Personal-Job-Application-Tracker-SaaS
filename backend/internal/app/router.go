package app

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/middleware"
	"personal-job-tracker/internal/modules/admin"
	"personal-job-tracker/internal/modules/applications"
	"personal-job-tracker/internal/modules/auth"
	"personal-job-tracker/internal/modules/cvs"
	"personal-job-tracker/internal/modules/dashboard"
	"personal-job-tracker/internal/modules/features"
	"personal-job-tracker/internal/modules/plans"
	"personal-job-tracker/internal/modules/users"
	"personal-job-tracker/internal/shared/response"
	"personal-job-tracker/internal/shared/validator"
)

// NewRouter builds the Gin engine with core global middlewares and API v1 routes.
func NewRouter(c *Container) *gin.Engine {
	if c.Config.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	validator.Init()

	r := gin.New()
	_ = r.SetTrustedProxies([]string{
		"127.0.0.1/32",
		"10.0.0.0/8",
		"172.16.0.0/12",
		"192.168.0.0/16",
	})
	r.MaxMultipartMemory = 8 << 20 // 8 MiB multipart memory cap (CV limit enforced at 5 MiB)

	r.Use(middleware.RequestID())
	r.Use(middleware.Recovery(c.Logger))
	r.Use(middleware.CORS(c.Config.FrontendURL))
	r.Use(middleware.CSRF(c.Config))

	r.GET("/health", func(ctx *gin.Context) {
		sqlDB, err := c.DB.DB()
		if err != nil || sqlDB.Ping() != nil {
			ctx.JSON(http.StatusServiceUnavailable, gin.H{
				"success": false,
				"message": "Database unavailable",
			})
			return
		}
		response.Success(ctx, "OK", gin.H{"status": "healthy"})
	})

	api := r.Group("/api/v1")
	api.GET("/auth/csrf", func(ctx *gin.Context) {
		token, err := middleware.GenerateCSRFToken()
		if err != nil {
			response.Error(ctx, err)
			return
		}
		middleware.SetCSRFCookie(ctx, c.Config, token)
		response.Success(ctx, "CSRF token issued", gin.H{"csrf_token": token})
	})

	auth.RegisterRoutes(api, c.AuthHandler)
	plans.RegisterRoutes(api, c.PlansHandler)

	protected := api.Group("")
	protected.Use(middleware.AuthRequired(c.Config, c.DB))
	users.RegisterRoutes(protected, c.UsersHandler)
	features.RegisterRoutes(protected, c.DB, c.FeaturesHandler)
	admin.RegisterRoutes(protected, c.AdminHandler)

	dashboardGroup := protected.Group("")
	dashboardGroup.Use(middleware.RequireFeature(c.DB, "dashboard"))
	dashboard.RegisterRoutes(dashboardGroup, c.DashboardHandler)

	appsGroup := protected.Group("")
	appsGroup.Use(middleware.RequireFeature(c.DB, "applications"))
	applications.RegisterRoutes(appsGroup, c.ApplicationsHandler)

	cvsGroup := protected.Group("")
	cvsGroup.Use(middleware.RequireFeature(c.DB, "cvs"))
	cvs.RegisterRoutes(cvsGroup, c.CVsHandler)

	return r
}
