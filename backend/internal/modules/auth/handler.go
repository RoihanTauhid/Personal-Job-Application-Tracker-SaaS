package auth

import (
	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/middleware"
	"personal-job-tracker/internal/shared/response"
	"personal-job-tracker/internal/shared/validator"
)

type Handler struct {
	svc Service
	cfg *config.Config
}

func NewHandler(svc Service, cfg *config.Config) *Handler {
	return &Handler{svc: svc, cfg: cfg}
}

func (h *Handler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}

	user, err := h.svc.Register(c.Request.Context(), req)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Created(c, "Registration successful", user)
}

func (h *Handler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}

	tokens, err := h.svc.Login(c.Request.Context(), req)
	if err != nil {
		response.Error(c, err)
		return
	}

	csrfToken, err := middleware.GenerateCSRFToken()
	if err != nil {
		response.Error(c, err)
		return
	}

	middleware.SetAuthCookies(c, h.cfg, tokens.AccessToken, tokens.RefreshToken)
	middleware.SetCSRFCookie(c, h.cfg, csrfToken)

	response.Success(c, "Login successful", LoginResponseData{User: tokens.User})
}

func (h *Handler) Refresh(c *gin.Context) {
	rawRefresh, err := c.Cookie(middleware.RefreshTokenCookieName)
	if err != nil || rawRefresh == "" {
		middleware.ClearAuthCookies(c, h.cfg)
		response.Error(c, errOrUnauthorized(err))
		return
	}

	tokens, err := h.svc.Refresh(c.Request.Context(), rawRefresh)
	if err != nil {
		middleware.ClearAuthCookies(c, h.cfg)
		response.Error(c, err)
		return
	}

	csrfToken, err := middleware.GenerateCSRFToken()
	if err != nil {
		response.Error(c, err)
		return
	}

	middleware.SetAuthCookies(c, h.cfg, tokens.AccessToken, tokens.RefreshToken)
	middleware.SetCSRFCookie(c, h.cfg, csrfToken)

	response.Success(c, "Token refreshed successfully", nil)
}

func (h *Handler) Logout(c *gin.Context) {
	rawRefresh, _ := c.Cookie(middleware.RefreshTokenCookieName)
	if err := h.svc.Logout(c.Request.Context(), rawRefresh); err != nil {
		response.Error(c, err)
		return
	}

	middleware.ClearAuthCookies(c, h.cfg)
	response.Success(c, "Logout successful", nil)
}

func (h *Handler) VerifyOTP(c *gin.Context) {
	var req VerifyOTPRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validasi gagal", validator.FormatValidationErrors(err))
		return
	}

	if err := h.svc.VerifyOTP(c.Request.Context(), req); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Email berhasil diverifikasi. Silakan masuk.", nil)
}

func (h *Handler) ResendOTP(c *gin.Context) {
	var req ResendOTPRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validasi gagal", validator.FormatValidationErrors(err))
		return
	}

	if err := h.svc.ResendOTP(c.Request.Context(), req); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Jika email terdaftar dan belum terverifikasi, kode OTP baru telah dikirim.", nil)
}
