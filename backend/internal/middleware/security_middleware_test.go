package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/config"
)

func TestRateLimiterEnforcesLimit(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	rl := NewRateLimiter(2, time.Minute)
	r.POST("/limited", rl.Middleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	for i := 0; i < 2; i++ {
		req := httptest.NewRequest(http.MethodPost, "/limited", nil)
		req.RemoteAddr = "192.0.2.10:1234"
		rr := httptest.NewRecorder()
		r.ServeHTTP(rr, req)
		if rr.Code != http.StatusOK {
			t.Fatalf("request %d expected 200, got %d", i+1, rr.Code)
		}
	}

	req := httptest.NewRequest(http.MethodPost, "/limited", nil)
	req.RemoteAddr = "192.0.2.10:1234"
	rr := httptest.NewRecorder()
	r.ServeHTTP(rr, req)
	if rr.Code != http.StatusTooManyRequests {
		t.Fatalf("3rd request expected 429, got %d", rr.Code)
	}
}

func TestCSRFRejectsUntrustedOriginAndMismatchedToken(t *testing.T) {
	gin.SetMode(gin.TestMode)
	cfg := &config.Config{
		FrontendURL:    "http://localhost:3000",
		CookieSameSite: "lax",
		JWTRefreshTTL:  24 * time.Hour,
	}

	r := gin.New()
	r.Use(CSRF(cfg))
	r.POST("/api/v1/applications", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	// Untrusted origin -> 403
	req := httptest.NewRequest(http.MethodPost, "/api/v1/applications", nil)
	req.Header.Set("Origin", "https://evil.example.com")
	req.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "abc"})
	req.Header.Set(CSRFHeaderName, "abc")
	rr := httptest.NewRecorder()
	r.ServeHTTP(rr, req)
	if rr.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for untrusted origin, got %d", rr.Code)
	}

	// Trusted origin + mismatched token -> 403
	req2 := httptest.NewRequest(http.MethodPost, "/api/v1/applications", nil)
	req2.Header.Set("Origin", "http://localhost:3000")
	req2.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "abc"})
	req2.Header.Set(CSRFHeaderName, "wrong")
	rr2 := httptest.NewRecorder()
	r.ServeHTTP(rr2, req2)
	if rr2.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for mismatched csrf token, got %d", rr2.Code)
	}

	// Trusted origin + matching token -> 200
	req3 := httptest.NewRequest(http.MethodPost, "/api/v1/applications", nil)
	req3.Header.Set("Origin", "http://localhost:3000")
	req3.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: "abc"})
	req3.Header.Set(CSRFHeaderName, "abc")
	rr3 := httptest.NewRecorder()
	r.ServeHTTP(rr3, req3)
	if rr3.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid csrf, got %d", rr3.Code)
	}
}
