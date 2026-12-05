package cvs

import "github.com/gin-gonic/gin"

// RegisterRoutes mounts /cvs endpoints behind AuthRequired middleware.
func RegisterRoutes(protected *gin.RouterGroup, h *Handler) {
	cvsGroup := protected.Group("/cvs")
	cvsGroup.POST("", h.Upload)
	cvsGroup.GET("", h.List)
	cvsGroup.GET("/:id/download", h.Download)
	cvsGroup.DELETE("/:id", h.Delete)
}
