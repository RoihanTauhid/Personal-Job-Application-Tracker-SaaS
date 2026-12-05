package users

import "github.com/gin-gonic/gin"

// RegisterRoutes mounts /users endpoints behind AuthRequired middleware.
func RegisterRoutes(protected *gin.RouterGroup, h *Handler) {
	usersGroup := protected.Group("/users")
	usersGroup.GET("/me", h.GetMe)
	usersGroup.GET("/me/subscription", h.GetSubscription)
	usersGroup.PATCH("/me", h.UpdateMe)
	usersGroup.PATCH("/me/password", h.ChangePassword)
	usersGroup.DELETE("/me", h.DeleteMe)
}
