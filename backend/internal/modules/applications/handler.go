package applications

import (
	"strconv"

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

func (h *Handler) List(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	query := ListApplicationsQuery{
		Page:           page,
		Limit:          limit,
		Search:         c.Query("search"),
		Status:         c.Query("status"),
		WorkLocation:   c.Query("work_location"),
		EmploymentType: c.Query("employment_type"),
	}

	items, meta, err := h.svc.List(c.Request.Context(), userID, query)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Paginated(c, items, meta)
}

func (h *Handler) Create(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	var req CreateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}

	item, err := h.svc.Create(c.Request.Context(), userID, req)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Created(c, "Application created successfully", item)
}

func (h *Handler) GetByID(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	item, err := h.svc.GetByID(c.Request.Context(), userID, appID)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "", item)
}

func (h *Handler) Update(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	var req UpdateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, "Validation failed", validator.FormatValidationErrors(err))
		return
	}

	item, err := h.svc.Update(c.Request.Context(), userID, appID, req)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Application updated successfully", item)
}

func (h *Handler) SoftDelete(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	if err := h.svc.SoftDelete(c.Request.Context(), userID, appID); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Application moved to trash", nil)
}

func (h *Handler) History(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	items, err := h.svc.ListHistory(c.Request.Context(), userID, appID)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "", items)
}

func (h *Handler) ListTrash(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	items, meta, err := h.svc.ListTrash(c.Request.Context(), userID, TrashListQuery{
		Page:   page,
		Limit:  limit,
		Search: c.Query("search"),
	})
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Paginated(c, items, meta)
}

func (h *Handler) Restore(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	if err := h.svc.Restore(c.Request.Context(), userID, appID); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Application restored successfully", nil)
}

func (h *Handler) PermanentDelete(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	appID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid application ID"))
		return
	}

	if err := h.svc.PermanentDelete(c.Request.Context(), userID, appID); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "Application permanently deleted", nil)
}
