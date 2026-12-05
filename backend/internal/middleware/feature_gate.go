package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

// RequireFeature enforces both global feature availability and the user's subscription plan entitlement.
func RequireFeature(db *gorm.DB, featureCode string) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()

		var feat models.FeatureDefinition
		if err := db.WithContext(ctx).Where("code = ?", featureCode).First(&feat).Error; err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{
				"success":             false,
				"code":                "FEATURE_UNAVAILABLE",
				"availability_status": models.FeatureUnderDevelopment,
				"message":             "Fitur ini sedang dalam pengembangan",
			})
			return
		}

		if feat.AvailabilityStatus != models.FeatureActive {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{
				"success":             false,
				"code":                "FEATURE_UNAVAILABLE",
				"availability_status": feat.AvailabilityStatus,
				"message":             "Fitur belum aktif untuk digunakan",
			})
			return
		}

		userID, ok := GetUserID(c)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"message": "Authentication required",
			})
			return
		}

		planID, err := resolveUserPlanID(db, userID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"code":    "PLAN_UPGRADE_REQUIRED",
				"message": "Paket Anda tidak memiliki akses ke fitur ini",
			})
			return
		}

		var pf models.PlanFeature
		if err := db.WithContext(ctx).
			Where("plan_id = ? AND feature_code = ? AND is_enabled = true", planID, featureCode).
			First(&pf).Error; err != nil {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"success": false,
				"code":    "PLAN_UPGRADE_REQUIRED",
				"message": "Upgrade paket Anda ke Pro untuk mengakses fitur ini",
			})
			return
		}

		c.Next()
	}
}

func resolveUserPlanID(db *gorm.DB, userID uuid.UUID) (uuid.UUID, error) {
	var sub struct {
		PlanID uuid.UUID
	}
	err := db.Table("subscriptions").
		Select("plan_id").
		Where("user_id = ? AND status = ? AND (expires_at IS NULL OR expires_at > NOW())", userID, models.SubscriptionActive).
		Order("created_at DESC").
		First(&sub).Error
	if err == nil {
		return sub.PlanID, nil
	}

	var freePlan struct {
		ID uuid.UUID
	}
	if err := db.Table("plans").Select("id").Where("code = 'free'").First(&freePlan).Error; err != nil {
		return uuid.Nil, err
	}
	return freePlan.ID, nil
}
