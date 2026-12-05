package plans

import (
	"github.com/gin-gonic/gin"

	"personal-job-tracker/internal/shared/response"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) ListPublic(c *gin.Context) {
	items, err := h.svc.ListPublicPlans(c.Request.Context())
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Success(c, "", items)
}

// RegisterRoutes mounts public /plans endpoints.
func RegisterRoutes(api *gin.RouterGroup, h *Handler) {
	api.GET("/plans", h.ListPublic)
}
