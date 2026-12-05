package cvs

import (
	"fmt"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"personal-job-tracker/internal/middleware"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/response"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) Upload(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	label := c.PostForm("label")
	fileHeader, err := c.FormFile("file")
	if err != nil && fileHeader == nil {
		response.ValidationError(c, "Validation failed", map[string]string{
			"file": "CV file is required",
		})
		return
	}

	dto, err := h.svc.Upload(c.Request.Context(), userID, label, fileHeader)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Created(c, "CV uploaded successfully", dto)
}

func (h *Handler) List(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	items, err := h.svc.List(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "", items)
}

func (h *Handler) Download(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	cvID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid CV ID"))
		return
	}

	payload, reader, err := h.svc.GetDownload(c.Request.Context(), userID, cvID)
	if err != nil {
		response.Error(c, err)
		return
	}
	defer func() { _ = reader.Close() }()

	c.Header("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, payload.OriginalFilename))
	c.Header("Content-Type", payload.MimeType)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Status(http.StatusOK)
	_, _ = io.Copy(c.Writer, reader)
}

func (h *Handler) Delete(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		response.Error(c, apperrors.Unauthorized("Authentication required"))
		return
	}

	cvID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperrors.BadRequest("Invalid CV ID"))
		return
	}

	if err := h.svc.Delete(c.Request.Context(), userID, cvID); err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "CV deleted successfully", nil)
}
