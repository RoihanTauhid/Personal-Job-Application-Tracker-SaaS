package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func matchAllowedOrigin(origin, allowedOrigins string) bool {
	trimmedOrigin := strings.TrimRight(strings.TrimSpace(origin), "/")
	if trimmedOrigin == "" {
		return false
	}
	for _, candidate := range strings.Split(allowedOrigins, ",") {
		if strings.TrimRight(strings.TrimSpace(candidate), "/") == trimmedOrigin {
			return true
		}
	}
	return false
}

// CORS configures strict origin-based Cross-Origin Resource Sharing with credentials enabled.
func CORS(allowedOrigin string) gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		originAllowed := matchAllowedOrigin(origin, allowedOrigin)
		if origin != "" && originAllowed {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Vary", "Origin")
		}

		c.Header("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token, X-Request-ID")
		c.Header("Access-Control-Expose-Headers", "Content-Disposition, X-CSRF-Token, X-Request-ID")

		if c.Request.Method == http.MethodOptions {
			if origin != "" && !originAllowed {
				c.AbortWithStatus(http.StatusForbidden)
				return
			}
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}
