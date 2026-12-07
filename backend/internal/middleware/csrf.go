package middleware

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/config"
)

const (
	CSRFCookieName = "csrf_token"
	CSRFHeaderName = "X-CSRF-Token"
)

// GenerateCSRFToken produces a cryptographically random URL-safe token.
func GenerateCSRFToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

// SetCSRFCookie writes the non-HttpOnly CSRF cookie and X-CSRF-Token response header.
func SetCSRFCookie(c *gin.Context, cfg *config.Config, token string) {
	sameSite := parseSameSite(cfg.CookieSameSite)
	c.SetSameSite(sameSite)
	maxAge := int(cfg.JWTRefreshTTL.Seconds())
	c.SetCookie(CSRFCookieName, token, maxAge, "/", cfg.CookieDomain, cfg.CookieSecure, false)
	c.Header(CSRFHeaderName, token)
}

// ClearCSRFCookie clears the CSRF cookie on logout or account deletion.
func ClearCSRFCookie(c *gin.Context, cfg *config.Config) {
	c.SetSameSite(parseSameSite(cfg.CookieSameSite))
	c.SetCookie(CSRFCookieName, "", -1, "/", cfg.CookieDomain, cfg.CookieSecure, false)
}

// CSRF validates Origin/Referer and double-submit CSRF tokens for state-changing requests.
func CSRF(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}

		if !isAllowedOrigin(c, cfg.FrontendURL) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Invalid request origin",
			})
			return
		}

		path := c.Request.URL.Path
		if path == "/api/v1/auth/login" ||
			path == "/api/v1/auth/register" ||
			path == "/api/v1/auth/verify-otp" ||
			path == "/api/v1/auth/resend-otp" {
			c.Next()
			return
		}

		cookieToken, err := c.Cookie(CSRFCookieName)
		headerToken := c.GetHeader(CSRFHeaderName)
		if err != nil || cookieToken == "" || headerToken == "" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Missing CSRF token",
			})
			return
		}

		if subtle.ConstantTimeCompare([]byte(cookieToken), []byte(headerToken)) != 1 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"message": "Invalid CSRF token",
			})
			return
		}

		c.Next()
	}
}

func isAllowedOrigin(c *gin.Context, allowedFrontendURL string) bool {
	origin := strings.TrimRight(c.GetHeader("Origin"), "/")
	if origin != "" {
		return matchAllowedOrigin(origin, allowedFrontendURL)
	}

	referer := c.GetHeader("Referer")
	if referer == "" {
		// Non-browser clients (e.g. curl/tests without Origin/Referer) still require valid CSRF token on protected endpoints.
		return true
	}

	refURL, err := url.Parse(referer)
	if err != nil {
		return false
	}
	refOrigin := refURL.Scheme + "://" + refURL.Host
	return matchAllowedOrigin(refOrigin, allowedFrontendURL)
}

func parseSameSite(mode string) http.SameSite {
	switch strings.ToLower(mode) {
	case "strict":
		return http.SameSiteStrictMode
	case "none":
		return http.SameSiteNoneMode
	default:
		return http.SameSiteLaxMode
	}
}
