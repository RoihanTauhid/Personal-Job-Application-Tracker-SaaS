package admin

import (
	"time"

	"github.com/google/uuid"
)

type PaginationQuery struct {
	Search   string `form:"search"`
	Status   string `form:"status"`
	Role     string `form:"role"`
	PlanCode string `form:"plan_code"`
	Entity   string `form:"entity_type"`
	Page     int    `form:"page"`
	Limit    int    `form:"limit"`
}

func (q *PaginationQuery) Normalize() (int, int) {
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 || limit > 100 {
		limit = 20
	}
	return page, limit
}

type AdminRecentUserDTO struct {
	ID            uuid.UUID `json:"id"`
	FullName      string    `json:"full_name"`
	Email         string    `json:"email"`
	Role          string    `json:"role"`
	AccountStatus string    `json:"account_status"`
	PlanCode      string    `json:"plan_code"`
	PlanName      string    `json:"plan_name"`
	CreatedAt     time.Time `json:"created_at"`
}

type AdminRecentPaymentDTO struct {
	ID                    uuid.UUID  `json:"id"`
	UserEmail             string     `json:"user_email"`
	PaymentGateway        *string    `json:"payment_gateway"`
	ExternalTransactionID *string    `json:"external_transaction_id"`
	Amount                int64      `json:"amount"`
	Status                string     `json:"status"`
	PaidAt                *time.Time `json:"paid_at"`
	CreatedAt             time.Time  `json:"created_at"`
}

type DashboardDTO struct {
	TotalUsers                int64                   `json:"total_users"`
	ActiveUsers               int64                   `json:"active_users"`
	SuspendedUsers            int64                   `json:"suspended_users"`
	TotalAdmins               int64                   `json:"total_admins"`
	FreePlanUsers             int64                   `json:"free_plan_users"`
	ProPlanUsers              int64                   `json:"pro_plan_users"`
	ActiveSubscriptions       int64                   `json:"active_subscriptions"`
	MonthlyRevenue            int64                   `json:"monthly_revenue"`
	TotalRevenue              int64                   `json:"total_revenue"`
	TotalApplications         int64                   `json:"total_applications"`
	TotalCVs                  int64                   `json:"total_cvs"`
	ActiveFeatures            int64                   `json:"active_features"`
	UnderDevelopmentFeatures  int64                   `json:"under_development_features"`
	ComingSoonFeatures        int64                   `json:"coming_soon_features"`
	DisabledFeatures          int64                   `json:"disabled_features"`
	RecentUsers               []AdminRecentUserDTO    `json:"recent_users"`
	RecentPayments            []AdminRecentPaymentDTO `json:"recent_payments"`
}

type AdminUserRowDTO struct {
	ID                 uuid.UUID `json:"id"`
	FullName           string    `json:"full_name"`
	Email              string    `json:"email"`
	Role               string    `json:"role"`
	AccountStatus      string    `json:"account_status"`
	SuspendedReason    *string   `json:"suspended_reason"`
	PlanCode           string    `json:"plan_code"`
	PlanName           string    `json:"plan_name"`
	SubscriptionStatus string    `json:"subscription_status"`
	ApplicationsCount  int64     `json:"applications_count"`
	CVsCount           int64     `json:"cvs_count"`
	CreatedAt          time.Time `json:"created_at"`
}

type AdminUserSubscriptionDTO struct {
	ID        uuid.UUID  `json:"id"`
	PlanID    uuid.UUID  `json:"plan_id"`
	PlanCode  string     `json:"plan_code"`
	PlanName  string     `json:"plan_name"`
	Status    string     `json:"status"`
	StartedAt time.Time  `json:"started_at"`
	ExpiresAt *time.Time `json:"expires_at"`
	AutoRenew bool       `json:"auto_renew"`
}

type AdminUserDetailDTO struct {
	ID                       uuid.UUID                  `json:"id"`
	FullName                 string                     `json:"full_name"`
	Email                    string                     `json:"email"`
	Role                     string                     `json:"role"`
	AccountStatus            string                     `json:"account_status"`
	SuspendedReason          *string                    `json:"suspended_reason"`
	CreatedAt                time.Time                  `json:"created_at"`
	UpdatedAt                time.Time                  `json:"updated_at"`
	ActiveApplicationsCount  int64                      `json:"active_applications_count"`
	TrashedApplicationsCount int64                      `json:"trashed_applications_count"`
	CVsCount                 int64                      `json:"cvs_count"`
	Subscriptions            []AdminUserSubscriptionDTO `json:"subscriptions"`
	Payments                 []AdminRecentPaymentDTO    `json:"payments"`
}

type UpdateUserStatusRequest struct {
	AccountStatus   string  `json:"account_status" binding:"required"`
	SuspendedReason *string `json:"suspended_reason"`
}

type PlanFeatureAssignmentDTO struct {
	FeatureCode        string `json:"feature_code"`
	FeatureName        string `json:"feature_name"`
	AvailabilityStatus string `json:"availability_status"`
	IsEnabled          bool   `json:"is_enabled"`
	UsageLimit         *int   `json:"usage_limit"`
}

type AdminPlanDTO struct {
	ID                    uuid.UUID                  `json:"id"`
	Name                  string                     `json:"name"`
	Code                  string                     `json:"code"`
	Description           *string                    `json:"description"`
	Price                 int64                      `json:"price"`
	BillingPeriod         string                     `json:"billing_period"`
	MaxActiveApplications *int                       `json:"max_active_applications"`
	MaxCVs                *int                       `json:"max_cvs"`
	AIMonthlyQuota        int                        `json:"ai_monthly_quota"`
	IsActive              bool                       `json:"is_active"`
	SubscribersCount      int64                      `json:"subscribers_count"`
	Features              []PlanFeatureAssignmentDTO `json:"features"`
	CreatedAt             time.Time                  `json:"created_at"`
	UpdatedAt             time.Time                  `json:"updated_at"`
}

type CreatePlanRequest struct {
	Name                  string  `json:"name" binding:"required,min=2,max=100"`
	Code                  string  `json:"code" binding:"required,min=2,max=50"`
	Description           *string `json:"description"`
	Price                 int64   `json:"price" binding:"min=0"`
	BillingPeriod         string  `json:"billing_period" binding:"required"`
	MaxActiveApplications *int    `json:"max_active_applications"`
	MaxCVs                *int    `json:"max_cvs"`
	AIMonthlyQuota        int     `json:"ai_monthly_quota" binding:"min=0"`
	IsActive              *bool   `json:"is_active"`
}

type UpdatePlanRequest struct {
	Name                  string  `json:"name" binding:"required,min=2,max=100"`
	Description           *string `json:"description"`
	Price                 int64   `json:"price" binding:"min=0"`
	BillingPeriod         string  `json:"billing_period" binding:"required"`
	MaxActiveApplications *int    `json:"max_active_applications"`
	MaxCVs                *int    `json:"max_cvs"`
	AIMonthlyQuota        int     `json:"ai_monthly_quota" binding:"min=0"`
	IsActive              bool    `json:"is_active"`
}

type PlanFeatureUpdateItem struct {
	FeatureCode string `json:"feature_code" binding:"required"`
	IsEnabled   bool   `json:"is_enabled"`
	UsageLimit  *int   `json:"usage_limit"`
}

type UpdatePlanFeaturesRequest struct {
	Features []PlanFeatureUpdateItem `json:"features" binding:"required"`
}

type AdminFeatureDTO struct {
	ID                 uuid.UUID `json:"id"`
	Code               string    `json:"code"`
	Name               string    `json:"name"`
	Description        *string   `json:"description"`
	Category           string    `json:"category"`
	AvailabilityStatus string    `json:"availability_status"`
	IsVisible          bool      `json:"is_visible"`
	AllowedPlans       []string  `json:"allowed_plans"`
	UpdatedAt          time.Time `json:"updated_at"`
}

type UpdateFeatureRequest struct {
	AvailabilityStatus string  `json:"availability_status" binding:"required"`
	IsVisible          *bool   `json:"is_visible"`
	Name               *string `json:"name"`
	Description        *string `json:"description"`
}

type AdminSubscriptionRowDTO struct {
	ID        uuid.UUID  `json:"id"`
	UserID    uuid.UUID  `json:"user_id"`
	UserName  string     `json:"user_name"`
	UserEmail string     `json:"user_email"`
	PlanID    uuid.UUID  `json:"plan_id"`
	PlanCode  string     `json:"plan_code"`
	PlanName  string     `json:"plan_name"`
	Price     int64      `json:"price"`
	Status    string     `json:"status"`
	StartedAt time.Time  `json:"started_at"`
	ExpiresAt *time.Time `json:"expires_at"`
	AutoRenew bool       `json:"auto_renew"`
	CreatedAt time.Time  `json:"created_at"`
}

type UpdateSubscriptionRequest struct {
	Status    string     `json:"status" binding:"required"`
	PlanID    *uuid.UUID `json:"plan_id"`
	ExpiresAt *time.Time `json:"expires_at"`
	AutoRenew *bool      `json:"auto_renew"`
}

type AdminPaymentRowDTO struct {
	ID                    uuid.UUID  `json:"id"`
	UserID                uuid.UUID  `json:"user_id"`
	UserName              string     `json:"user_name"`
	UserEmail             string     `json:"user_email"`
	SubscriptionID        *uuid.UUID `json:"subscription_id"`
	PlanName              string     `json:"plan_name"`
	PaymentGateway        *string    `json:"payment_gateway"`
	ExternalTransactionID *string    `json:"external_transaction_id"`
	Amount                int64      `json:"amount"`
	Status                string     `json:"status"`
	PaidAt                *time.Time `json:"paid_at"`
	CreatedAt             time.Time  `json:"created_at"`
}

type PlanBreakdownItem struct {
	PlanCode string `json:"plan_code"`
	PlanName string `json:"plan_name"`
	Users    int64  `json:"users"`
}

type DailySignupPoint struct {
	Date  string `json:"date"`
	Count int64  `json:"count"`
}

type MonthlyRevenuePoint struct {
	Month   string `json:"month"`
	Revenue int64  `json:"revenue"`
}

type AnalyticsDTO struct {
	TotalUsers         int64                 `json:"total_users"`
	PaidUsers          int64                 `json:"paid_users"`
	FreeToProRate      float64               `json:"free_to_pro_rate"`
	TotalRevenue       int64                 `json:"total_revenue"`
	ActiveSubscriptions int64                `json:"active_subscriptions"`
	PlanBreakdown      []PlanBreakdownItem   `json:"plan_breakdown"`
	DailySignups       []DailySignupPoint    `json:"daily_signups"`
	MonthlyRevenue     []MonthlyRevenuePoint `json:"monthly_revenue"`
}

type SystemSettingDTO struct {
	Key       string    `json:"key"`
	Value     string    `json:"value"`
	UpdatedAt time.Time `json:"updated_at"`
}

type UpdateSettingsRequest struct {
	Settings map[string]string `json:"settings" binding:"required"`
}

type ActivityLogDTO struct {
	ID         uuid.UUID `json:"id"`
	AdminID    uuid.UUID `json:"admin_user_id"`
	AdminEmail string    `json:"admin_email"`
	AdminName  string    `json:"admin_name"`
	Action     string    `json:"action"`
	EntityType string    `json:"entity_type"`
	EntityID   *string   `json:"entity_id"`
	OldValues  *string   `json:"old_values"`
	NewValues  *string   `json:"new_values"`
	IPAddress  *string   `json:"ip_address"`
	CreatedAt  time.Time `json:"created_at"`
}
