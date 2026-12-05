package plans

import (
	"github.com/google/uuid"
)

type PlanFeatureDTO struct {
	Code               string  `json:"code"`
	Name               string  `json:"name"`
	Description        *string `json:"description"`
	Category           string  `json:"category"`
	AvailabilityStatus string  `json:"availability_status"`
	IsVisible          bool    `json:"is_visible"`
	IsEnabled          bool    `json:"is_enabled"`
	UsageLimit         *int    `json:"usage_limit"`
}

type PlanDTO struct {
	ID                    uuid.UUID        `json:"id"`
	Name                  string           `json:"name"`
	Code                  string           `json:"code"`
	Description           *string          `json:"description"`
	Price                 int64            `json:"price"`
	BillingPeriod         string           `json:"billing_period"`
	MaxActiveApplications *int             `json:"max_active_applications"`
	MaxCVs                *int             `json:"max_cvs"`
	AIMonthlyQuota        int              `json:"ai_monthly_quota"`
	IsActive              bool             `json:"is_active"`
	Features              []PlanFeatureDTO `json:"features"`
}
