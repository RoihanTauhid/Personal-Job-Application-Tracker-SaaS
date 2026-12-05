package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/shared/security"
)

const (
	AccessTokenCookieName  = "access_token"
	RefreshTokenCookieName = "refresh_token"
	ContextUserIDKey       = "user_id"
	ContextUserRoleKey     = "user_role"
)

// AuthRequired verifies the HttpOnly access_token cookie and binds the verified user UUID and DB role to context.
func AuthRequired(cfg *config.Config, db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken, err := c.Cookie(AccessTokenCookieName)
		if err != nil || rawToken == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "Authentication required",
			})
			return
		}

		claims, err := security.ParseToken(rawToken, cfg.JWTAccessSecret, security.TokenTypeAccess)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "Invalid or expired session",
			})
			return
		}

		userID, err := uuid.Parse(claims.Subject)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "Invalid session subject",
			})
			return
		}

		var user struct {
			ID            uuid.UUID
			Role          string
			AccountStatus string
		}
		if err := db.WithContext(c.Request.Context()).
			Table("users").
			Select("id, role, account_status").
			Where("id = ?", userID).
			First(&user).Error; err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "User session is no longer valid",
			})
			return
		}

		if user.AccountStatus != models.AccountStatusActive {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Account has been suspended",
			})
			return
		}

		c.Set(ContextUserIDKey, user.ID)
		c.Set(ContextUserRoleKey, user.Role)
		c.Next()
	}
}

// AdminRequired enforces that the authenticated user holds the admin role.
func AdminRequired() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, ok := GetUserRole(c)
		if !ok || role != models.RoleAdmin {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Administrator access required",
			})
			return
		}
		c.Next()
	}
}

// GetUserID extracts the verified user UUID set by AuthRequired.
func GetUserID(c *gin.Context) (uuid.UUID, bool) {
	val, exists := c.Get(ContextUserIDKey)
	if !exists {
		return uuid.Nil, false
	}
	uid, ok := val.(uuid.UUID)
	return uid, ok && uid != uuid.Nil
}

// GetUserRole extracts the verified user role set by AuthRequired.
func GetUserRole(c *gin.Context) (string, bool) {
	val, exists := c.Get(ContextUserRoleKey)
	if !exists {
		return "", false
	}
	role, ok := val.(string)
	return role, ok && role != ""
}

// SetAuthCookies writes HttpOnly access and refresh cookies according to environment configuration.
func SetAuthCookies(c *gin.Context, cfg *config.Config, accessToken, refreshToken string) {
	sameSite := parseSameSite(cfg.CookieSameSite)

	c.SetSameSite(sameSite)
	c.SetCookie(
		AccessTokenCookieName,
		accessToken,
		int(cfg.JWTAccessTTL.Seconds()),
		"/",
		cfg.CookieDomain,
		cfg.CookieSecure,
		true,
	)

	c.SetSameSite(sameSite)
	c.SetCookie(
		RefreshTokenCookieName,
		refreshToken,
		int(cfg.JWTRefreshTTL.Seconds()),
		"/api/v1/auth",
		cfg.CookieDomain,
		cfg.CookieSecure,
		true,
	)
}

// ClearAuthCookies expires access, refresh, and CSRF cookies on logout or account deletion.
func ClearAuthCookies(c *gin.Context, cfg *config.Config) {
	sameSite := parseSameSite(cfg.CookieSameSite)

	c.SetSameSite(sameSite)
	c.SetCookie(AccessTokenCookieName, "", -1, "/", cfg.CookieDomain, cfg.CookieSecure, true)

	c.SetSameSite(sameSite)
	c.SetCookie(RefreshTokenCookieName, "", -1, "/api/v1/auth", cfg.CookieDomain, cfg.CookieSecure, true)

	ClearCSRFCookie(c, cfg)
}
