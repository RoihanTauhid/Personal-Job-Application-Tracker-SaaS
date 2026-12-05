package applications

import "github.com/gin-gonic/gin"

// RegisterRoutes mounts /applications endpoints behind AuthRequired middleware.
func RegisterRoutes(protected *gin.RouterGroup, h *Handler) {
	apps := protected.Group("/applications")
	apps.GET("", h.List)
	apps.POST("", h.Create)
	apps.GET("/trash", h.ListTrash)
	apps.GET("/:id", h.GetByID)
	apps.PATCH("/:id", h.Update)
	apps.DELETE("/:id", h.SoftDelete)
	apps.GET("/:id/history", h.History)
	apps.POST("/:id/restore", h.Restore)
	apps.DELETE("/:id/permanent", h.PermanentDelete)
}
