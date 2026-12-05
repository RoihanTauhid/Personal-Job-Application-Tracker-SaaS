package admin

import (
	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/middleware"
)

// RegisterRoutes mounts /admin endpoints behind AuthRequired and AdminRequired middlewares.
func RegisterRoutes(protected *gin.RouterGroup, h *Handler) {
	group := protected.Group("/admin")
	group.Use(middleware.AdminRequired())

	group.GET("/dashboard", h.GetDashboard)

	group.GET("/users", h.ListUsers)
	group.GET("/users/:id", h.GetUserDetail)
	group.PATCH("/users/:id/status", h.UpdateUserStatus)
	group.DELETE("/users/:id", h.DeleteUser)

	group.GET("/plans", h.ListPlans)
	group.POST("/plans", h.CreatePlan)
	group.PATCH("/plans/:id", h.UpdatePlan)
	group.PUT("/plans/:id/features", h.UpdatePlanFeatures)

	group.GET("/features", h.ListFeatures)
	group.PATCH("/features/:code", h.UpdateFeature)

	group.GET("/subscriptions", h.ListSubscriptions)
	group.PATCH("/subscriptions/:id", h.UpdateSubscription)

	group.GET("/payments", h.ListPayments)
	group.GET("/analytics", h.GetAnalytics)

	group.GET("/settings", h.ListSettings)
	group.PUT("/settings", h.UpdateSettings)

	group.GET("/activity-logs", h.ListActivityLogs)
}
