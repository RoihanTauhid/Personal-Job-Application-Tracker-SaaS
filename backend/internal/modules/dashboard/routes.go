package dashboard

import "github.com/gin-gonic/gin"

// RegisterRoutes mounts /dashboard endpoints behind AuthRequired middleware.
func RegisterRoutes(protected *gin.RouterGroup, h *Handler) {
	protected.GET("/dashboard", h.Get)
}
