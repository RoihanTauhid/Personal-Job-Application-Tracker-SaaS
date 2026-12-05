package features

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/middleware"
	"personal-job-tracker/internal/models"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/response"
)

type UserFeatureDTO struct {
	Code               string   `json:"code"`
	Name               string   `json:"name"`
	Description        *string  `json:"description"`
	Category           string   `json:"category"`
	AvailabilityStatus string   `json:"availability_status"`
	IsVisible          bool     `json:"is_visible"`
	AllowedPlans       []string `json:"allowed_plans"`
	PlanEnabled        bool     `json:"plan_enabled"`
	UsageLimit         *int     `json:"usage_limit"`
	CanAccess          bool     `json:"can_access"`
}

type Service interface {
	ListForUser(ctx context.Context, userID uuid.UUID) ([]UserFeatureDTO, error)
}

type service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) Service {
	return &service{db: db}
}

func (s *service) ListForUser(ctx context.Context, userID uuid.UUID) ([]UserFeatureDTO, error) {
	var features []models.FeatureDefinition
	if err := s.db.WithContext(ctx).
		Where("is_visible = true").
		Order("category ASC, name ASC").
		Find(&features).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var allPlans []models.Plan
	if err := s.db.WithContext(ctx).Where("is_active = true").Order("price ASC").Find(&allPlans).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	planCodeByID := make(map[uuid.UUID]string, len(allPlans))
	var freePlanID uuid.UUID
	for _, p := range allPlans {
		planCodeByID[p.ID] = p.Code
		if p.Code == "free" {
			freePlanID = p.ID
		}
	}

	activePlanID := freePlanID
	var sub models.Subscription
	if err := s.db.WithContext(ctx).
		Where("user_id = ? AND status = ? AND (expires_at IS NULL OR expires_at > NOW())", userID, models.SubscriptionActive).
		Order("created_at DESC").
		First(&sub).Error; err == nil {
		activePlanID = sub.PlanID
	}

	var planFeatures []models.PlanFeature
	if err := s.db.WithContext(ctx).Find(&planFeatures).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	allowedByFeature := make(map[string][]string)
	userPlanFeature := make(map[string]models.PlanFeature)
	for _, pf := range planFeatures {
		if pf.IsEnabled {
			if code, ok := planCodeByID[pf.PlanID]; ok {
				allowedByFeature[pf.FeatureCode] = append(allowedByFeature[pf.FeatureCode], code)
			}
		}
		if pf.PlanID == activePlanID {
			userPlanFeature[pf.FeatureCode] = pf
		}
	}

	result := make([]UserFeatureDTO, 0, len(features))
	for _, f := range features {
		pf, hasPF := userPlanFeature[f.Code]
		planEnabled := hasPF && pf.IsEnabled
		allowed := allowedByFeature[f.Code]
		if allowed == nil {
			allowed = []string{}
		}

		result = append(result, UserFeatureDTO{
			Code:               f.Code,
			Name:               f.Name,
			Description:        f.Description,
			Category:           f.Category,
			AvailabilityStatus: f.AvailabilityStatus,
			IsVisible:          f.IsVisible,
			AllowedPlans:       allowed,
			PlanEnabled:        planEnabled,
			UsageLimit:         pf.UsageLimit,
			CanAccess:          f.AvailabilityStatus == models.FeatureActive && planEnabled,
		})
	}

	return result, nil
}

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

	items, err := h.svc.ListForUser(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, err)
		return
	}

	response.Success(c, "", items)
}

func (h *Handler) RoadmapStub(featureCode string) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "Fitur aktif pada level otorisasi; modul penuh siap diintegrasikan.",
			"data": gin.H{
				"feature_code": featureCode,
				"status":       "active",
			},
		})
	}
}

// RegisterRoutes mounts /features and gated roadmap stub routes behind AuthRequired middleware.
func RegisterRoutes(protected *gin.RouterGroup, db *gorm.DB, h *Handler) {
	protected.GET("/features", h.List)
	protected.GET("/ai/smart-import", middleware.RequireFeature(db, "ai_smart_import"), h.RoadmapStub("ai_smart_import"))
	protected.GET("/calendar/events", middleware.RequireFeature(db, "interview_calendar"), h.RoadmapStub("interview_calendar"))
	protected.GET("/reminders", middleware.RequireFeature(db, "reminders"), h.RoadmapStub("reminders"))
	protected.GET("/export", middleware.RequireFeature(db, "export"), h.RoadmapStub("export"))
}
