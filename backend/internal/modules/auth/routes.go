package auth

import (
	"time"

	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/middleware"
	apperrors "personal-job-tracker/internal/shared/errors"
)

func errOrUnauthorized(err error) error {
	if err != nil {
		return apperrors.Unauthorized("Refresh token is missing")
	}
	return apperrors.Unauthorized("Invalid or expired refresh token")
}

// RegisterRoutes mounts /auth endpoints with rate limiting on sensitive operations.
func RegisterRoutes(api *gin.RouterGroup, h *Handler) {
	authGroup := api.Group("/auth")
	sensitiveLimiter := middleware.NewRateLimiter(20, time.Minute).Middleware()

	authGroup.POST("/register", sensitiveLimiter, h.Register)
	authGroup.POST("/verify-otp", sensitiveLimiter, h.VerifyOTP)
	authGroup.POST("/resend-otp", sensitiveLimiter, h.ResendOTP)
	authGroup.POST("/login", sensitiveLimiter, h.Login)
	authGroup.POST("/refresh", sensitiveLimiter, h.Refresh)
	authGroup.POST("/logout", h.Logout)
}
