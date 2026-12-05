package users

import (
	"time"

	"github.com/google/uuid"
)

type ProfileDTO struct {
	ID            uuid.UUID `json:"id"`
	FullName      string    `json:"full_name"`
	Email         string    `json:"email"`
	Role          string    `json:"role"`
	AccountStatus string    `json:"account_status"`
	PlanCode      string    `json:"plan_code"`
	PlanName      string    `json:"plan_name"`
	CreatedAt     time.Time `json:"created_at"`
}

type UpdateProfileRequest struct {
	FullName string `json:"full_name" binding:"required,min=2,max=100"`
}

type UpdateProfileResponseDTO struct {
	ID            uuid.UUID `json:"id"`
	FullName      string    `json:"full_name"`
	Email         string    `json:"email"`
	Role          string    `json:"role"`
	AccountStatus string    `json:"account_status"`
}

type MyPaymentDTO struct {
	ID                    uuid.UUID  `json:"id"`
	PaymentGateway        *string    `json:"payment_gateway"`
	ExternalTransactionID *string    `json:"external_transaction_id"`
	Amount                int64      `json:"amount"`
	Status                string     `json:"status"`
	PaidAt                *time.Time `json:"paid_at"`
	CreatedAt             time.Time  `json:"created_at"`
}

type MySubscriptionDTO struct {
	SubscriptionID        *uuid.UUID     `json:"subscription_id"`
	PlanID                *uuid.UUID     `json:"plan_id"`
	PlanCode              string         `json:"plan_code"`
	PlanName              string         `json:"plan_name"`
	Price                 int64          `json:"price"`
	BillingPeriod         string         `json:"billing_period"`
	MaxActiveApplications *int           `json:"max_active_applications"`
	MaxCVs                *int           `json:"max_cvs"`
	AIMonthlyQuota        int            `json:"ai_monthly_quota"`
	Status                string         `json:"status"`
	StartedAt             *time.Time     `json:"started_at"`
	ExpiresAt             *time.Time     `json:"expires_at"`
	AutoRenew             bool           `json:"auto_renew"`
	Payments              []MyPaymentDTO `json:"payments"`
}

type ChangePasswordRequest struct {
	CurrentPassword string `json:"current_password" binding:"required"`
	NewPassword     string `json:"new_password" binding:"required,min=8,max=72"`
}

type DeleteAccountRequest struct {
	Confirmation string `json:"confirmation" binding:"required"`
}
