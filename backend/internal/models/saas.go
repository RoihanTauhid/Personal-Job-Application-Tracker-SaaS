package models

import (
	"time"

	"github.com/google/uuid"
)

type Plan struct {
	ID                    uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	Name                  string    `gorm:"type:varchar(100);not null"`
	Code                  string    `gorm:"type:varchar(50);uniqueIndex;not null"`
	Description           *string   `gorm:"type:text"`
	Price                 int64     `gorm:"not null;default:0"`
	BillingPeriod         string    `gorm:"type:varchar(20);not null;default:'monthly'"`
	MaxActiveApplications *int      `gorm:"type:int"`
	MaxCVs                *int      `gorm:"type:int"`
	AIMonthlyQuota        int       `gorm:"not null;default:0"`
	IsActive              bool      `gorm:"not null;default:true"`
	CreatedAt             time.Time `gorm:"not null;default:now()"`
	UpdatedAt             time.Time `gorm:"not null;default:now()"`
}

func (Plan) TableName() string {
	return "plans"
}

const (
	FeatureActive           = "Active"
	FeatureUnderDevelopment = "Under Development"
	FeatureComingSoon       = "Coming Soon"
	FeatureDisabled         = "Disabled"
)

var ValidFeatureStatuses = []string{
	FeatureActive,
	FeatureUnderDevelopment,
	FeatureComingSoon,
	FeatureDisabled,
}

func IsValidFeatureStatus(s string) bool {
	return contains(ValidFeatureStatuses, s)
}

type FeatureDefinition struct {
	ID                 uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	Code               string    `gorm:"type:varchar(50);uniqueIndex;not null"`
	Name               string    `gorm:"type:varchar(100);not null"`
	Description        *string   `gorm:"type:text"`
	Category           string    `gorm:"type:varchar(50);not null"`
	AvailabilityStatus string    `gorm:"type:varchar(30);not null;default:'Under Development'"`
	IsVisible          bool      `gorm:"not null;default:true"`
	CreatedAt          time.Time `gorm:"not null;default:now()"`
	UpdatedAt          time.Time `gorm:"not null;default:now()"`
}

func (FeatureDefinition) TableName() string {
	return "feature_definitions"
}

type PlanFeature struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	PlanID      uuid.UUID `gorm:"type:uuid;not null"`
	FeatureCode string    `gorm:"type:varchar(50);not null"`
	IsEnabled   bool      `gorm:"not null;default:false"`
	UsageLimit  *int      `gorm:"type:int"`
	CreatedAt   time.Time `gorm:"not null;default:now()"`
	UpdatedAt   time.Time `gorm:"not null;default:now()"`
}

func (PlanFeature) TableName() string {
	return "plan_features"
}

const (
	SubscriptionPending   = "Pending"
	SubscriptionActive    = "Active"
	SubscriptionExpired   = "Expired"
	SubscriptionCancelled = "Cancelled"
	SubscriptionPastDue   = "Past Due"
)

type Subscription struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID    uuid.UUID  `gorm:"type:uuid;not null;index"`
	PlanID    uuid.UUID  `gorm:"type:uuid;not null"`
	Status    string     `gorm:"type:varchar(20);not null;default:'Active'"`
	StartedAt time.Time  `gorm:"not null;default:now()"`
	ExpiresAt *time.Time `gorm:"type:timestamptz"`
	AutoRenew bool       `gorm:"not null;default:false"`
	CreatedAt time.Time  `gorm:"not null;default:now()"`
	UpdatedAt time.Time  `gorm:"not null;default:now()"`
}

func (Subscription) TableName() string {
	return "subscriptions"
}

const (
	PaymentPending  = "Pending"
	PaymentPaid     = "Paid"
	PaymentFailed   = "Failed"
	PaymentExpired  = "Expired"
	PaymentRefunded = "Refunded"
)

type Payment struct {
	ID                    uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID                uuid.UUID  `gorm:"type:uuid;not null;index"`
	SubscriptionID        *uuid.UUID `gorm:"type:uuid"`
	PaymentGateway        *string    `gorm:"type:varchar(50)"`
	ExternalTransactionID *string    `gorm:"type:varchar(255)"`
	Amount                int64      `gorm:"not null;default:0"`
	Status                string     `gorm:"type:varchar(20);not null;default:'Pending'"`
	WebhookPayload        *string    `gorm:"type:jsonb"`
	PaidAt                *time.Time `gorm:"type:timestamptz"`
	CreatedAt             time.Time  `gorm:"not null;default:now()"`
	UpdatedAt             time.Time  `gorm:"not null;default:now()"`
}

func (Payment) TableName() string {
	return "payments"
}

type SystemSetting struct {
	Key       string    `gorm:"type:varchar(100);primaryKey"`
	Value     string    `gorm:"type:text;not null"`
	UpdatedAt time.Time `gorm:"not null;default:now()"`
}

func (SystemSetting) TableName() string {
	return "system_settings"
}

type AdminActivityLog struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	AdminUserID uuid.UUID `gorm:"type:uuid;not null"`
	Action      string    `gorm:"type:varchar(100);not null"`
	EntityType  string    `gorm:"type:varchar(50);not null"`
	EntityID    *string   `gorm:"type:varchar(100)"`
	OldValues   *string   `gorm:"type:jsonb"`
	NewValues   *string   `gorm:"type:jsonb"`
	IPAddress   *string   `gorm:"type:varchar(64)"`
	CreatedAt   time.Time `gorm:"not null;default:now()"`
}

func (AdminActivityLog) TableName() string {
	return "admin_activity_logs"
}

type EmailVerificationOTP struct {
	ID         uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID     uuid.UUID  `gorm:"type:uuid;not null;index"`
	CodeHash   string     `gorm:"type:varchar(64);not null"`
	ExpiresAt  time.Time  `gorm:"type:timestamptz;not null"`
	Attempts   int        `gorm:"not null;default:0"`
	ConsumedAt *time.Time `gorm:"type:timestamptz"`
	CreatedAt  time.Time  `gorm:"not null;default:now()"`
}

func (EmailVerificationOTP) TableName() string {
	return "email_verification_otps"
}
