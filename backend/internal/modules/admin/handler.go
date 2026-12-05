package admin

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"personal-job-tracker/internal/middleware"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/response"
	"personal-job-tracker/internal/shared/validator"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func parseUUIDParam(c *gin.Context, param string) (uuid.UUID, bool) {
	id, err := uuid.Parse(c.Param(param))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Parameter ID tidak valid"))
		return uuid.Nil, false
	}
	return id, true
}

func requireAdminID(c *gin.Context) (uuid.UUID, bool) {
	adminID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return uuid.Nil, false
	}
	return adminID, true
}

func (h *Handler) GetDashboard(c *gin.Context) {
	data, err := h.svc.GetDashboard(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", data)
}

func (h *Handler) ListUsers(c *gin.Context) {
	var q PaginationQuery
	_ = c.ShouldBindQuery(&q)
	rows, meta, err := h.svc.ListUsers(c.Request.Context(), q)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Paginated(c, rows, meta)
}

func (h *Handler) GetUserDetail(c *gin.Context) {
	userID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	data, err := h.svc.GetUserDetail(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", data)
}

func (h *Handler) UpdateUserStatus(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	targetID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	var req UpdateUserStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.UpdateUserStatus(c.Request.Context(), adminID, targetID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Status pengguna diperbarui", data)
}

func (h *Handler) DeleteUser(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	targetID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	if err := h.svc.DeleteUser(c.Request.Context(), adminID, targetID, c.ClientIP()); err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Pengguna berhasil dihapus permanen", nil)
}

func (h *Handler) ListPlans(c *gin.Context) {
	items, err := h.svc.ListPlans(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", items)
}

func (h *Handler) CreatePlan(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	var req CreatePlanRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.CreatePlan(c.Request.Context(), adminID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Created(c, "Paket langganan dibuat", data)
}

func (h *Handler) UpdatePlan(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	planID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	var req UpdatePlanRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.UpdatePlan(c.Request.Context(), adminID, planID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Paket langganan diperbarui", data)
}

func (h *Handler) UpdatePlanFeatures(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	planID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	var req UpdatePlanFeaturesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.UpdatePlanFeatures(c.Request.Context(), adminID, planID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Akses fitur paket diperbarui", data)
}

func (h *Handler) ListFeatures(c *gin.Context) {
	items, err := h.svc.ListFeatures(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", items)
}

func (h *Handler) UpdateFeature(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	code := c.Param("code")
	var req UpdateFeatureRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.UpdateFeature(c.Request.Context(), adminID, code, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Status fitur diperbarui", data)
}

func (h *Handler) ListSubscriptions(c *gin.Context) {
	var q PaginationQuery
	_ = c.ShouldBindQuery(&q)
	rows, meta, err := h.svc.ListSubscriptions(c.Request.Context(), q)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Paginated(c, rows, meta)
}

func (h *Handler) UpdateSubscription(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	subID, ok := parseUUIDParam(c, "id")
	if !ok {
		return
	}
	var req UpdateSubscriptionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	data, err := h.svc.UpdateSubscription(c.Request.Context(), adminID, subID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Langganan diperbarui", data)
}

func (h *Handler) ListPayments(c *gin.Context) {
	var q PaginationQuery
	_ = c.ShouldBindQuery(&q)
	rows, meta, err := h.svc.ListPayments(c.Request.Context(), q)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Paginated(c, rows, meta)
}

func (h *Handler) GetAnalytics(c *gin.Context) {
	data, err := h.svc.GetAnalytics(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", data)
}

func (h *Handler) ListSettings(c *gin.Context) {
	items, err := h.svc.ListSettings(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", items)
}

func (h *Handler) UpdateSettings(c *gin.Context) {
	adminID, ok := requireAdminID(c)
	if !ok {
		return
	}
	var req UpdateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}
	items, err := h.svc.UpdateSettings(c.Request.Context(), adminID, req, c.ClientIP())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "Pengaturan sistem disimpan", items)
}

func (h *Handler) ListActivityLogs(c *gin.Context) {
	var q PaginationQuery
	_ = c.ShouldBindQuery(&q)
	rows, meta, err := h.svc.ListActivityLogs(c.Request.Context(), q)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Paginated(c, rows, meta)
}
