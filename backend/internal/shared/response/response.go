package response

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	apperrors "personal-job-tracker/internal/shared/errors"
)

// Meta holds pagination metadata for list responses.
type Meta struct {
	Page       int   `json:"page"`
	Limit      int   `json:"limit"`
	Total      int64 `json:"total"`
	TotalPages int   `json:"total_pages"`
}

// Success sends a standard 200 OK JSON envelope.
func Success(c *gin.Context, message string, data any) {
	payload := gin.H{"success": true}
	if message != "" {
		payload["message"] = message
	}
	if data != nil {
		payload["data"] = data
	}
	c.JSON(http.StatusOK, payload)
}

// Created sends a standard 201 Created JSON envelope.
func Created(c *gin.Context, message string, data any) {
	payload := gin.H{"success": true}
	if message != "" {
		payload["message"] = message
	}
	if data != nil {
		payload["data"] = data
	}
	c.JSON(http.StatusCreated, payload)
}

// Paginated sends a standard paginated list JSON envelope.
func Paginated(c *gin.Context, data any, meta Meta) {
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    data,
		"meta":    meta,
	})
}

// Error translates an error (AppError or unexpected error) into a safe JSON error response.
func Error(c *gin.Context, err error) {
	var appErr *apperrors.AppError
	if errors.As(err, &appErr) {
		payload := gin.H{
			"success": false,
			"message": appErr.Message,
		}
		if appErr.Code != "" {
			payload["code"] = appErr.Code
		}
		if len(appErr.Fields) > 0 {
			payload["errors"] = appErr.Fields
		}
		c.JSON(appErr.StatusCode, payload)
		return
	}

	c.JSON(http.StatusInternalServerError, gin.H{
		"success": false,
		"message": "Internal server error",
	})
}

// ValidationError sends a 422 JSON response with field-level errors.
func ValidationError(c *gin.Context, message string, fields map[string]string) {
	if message == "" {
		message = "Validation failed"
	}
	c.JSON(http.StatusUnprocessableEntity, gin.H{
		"success": false,
		"message": message,
		"errors":  fields,
	})
}
