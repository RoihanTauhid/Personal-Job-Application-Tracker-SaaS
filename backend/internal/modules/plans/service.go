package plans

import (
	"context"

	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
	apperrors "personal-job-tracker/internal/shared/errors"
)

type Service interface {
	ListPublicPlans(ctx context.Context) ([]PlanDTO, error)
}

type service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) Service {
	return &service{db: db}
}

func (s *service) ListPublicPlans(ctx context.Context) ([]PlanDTO, error) {
	var plans []models.Plan
	if err := s.db.WithContext(ctx).
		Where("is_active = true").
		Order("price ASC, created_at ASC").
		Find(&plans).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var features []models.FeatureDefinition
	if err := s.db.WithContext(ctx).
		Order("category ASC, name ASC").
		Find(&features).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var planFeatures []models.PlanFeature
	if err := s.db.WithContext(ctx).Find(&planFeatures).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	pfLookup := make(map[string]models.PlanFeature, len(planFeatures))
	for _, pf := range planFeatures {
		pfLookup[pf.PlanID.String()+":"+pf.FeatureCode] = pf
	}

	result := make([]PlanDTO, 0, len(plans))
	for _, plan := range plans {
		featureList := make([]PlanFeatureDTO, 0, len(features))
		for _, feat := range features {
			if !feat.IsVisible {
				continue
			}
			pf, exists := pfLookup[plan.ID.String()+":"+feat.Code]
			featureList = append(featureList, PlanFeatureDTO{
				Code:               feat.Code,
				Name:               feat.Name,
				Description:        feat.Description,
				Category:           feat.Category,
				AvailabilityStatus: feat.AvailabilityStatus,
				IsVisible:          feat.IsVisible,
				IsEnabled:          exists && pf.IsEnabled,
				UsageLimit:         pf.UsageLimit,
			})
		}

		result = append(result, PlanDTO{
			ID:                    plan.ID,
			Name:                  plan.Name,
			Code:                  plan.Code,
			Description:           plan.Description,
			Price:                 plan.Price,
			BillingPeriod:         plan.BillingPeriod,
			MaxActiveApplications: plan.MaxActiveApplications,
			MaxCVs:                plan.MaxCVs,
			AIMonthlyQuota:        plan.AIMonthlyQuota,
			IsActive:              plan.IsActive,
			Features:              featureList,
		})
	}

	return result, nil
}
