package auth

import "github.com/google/uuid"

type RegisterRequest struct {
	FullName string `json:"full_name" binding:"required,min=2,max=100"`
	Email    string `json:"email" binding:"required,email,max=255"`
	Password string `json:"password" binding:"required,min=8,max=72"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type VerifyOTPRequest struct {
	Email string `json:"email" binding:"required,email"`
	Code  string `json:"code" binding:"required,len=6"`
}

type ResendOTPRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type UserSummaryDTO struct {
	ID                   uuid.UUID `json:"id"`
	FullName             string    `json:"full_name"`
	Email                string    `json:"email"`
	Role                 string    `json:"role"`
	AccountStatus        string    `json:"account_status"`
	EmailVerified        bool      `json:"email_verified"`
	RequiresVerification bool      `json:"requires_verification,omitempty"`
}

type LoginResponseData struct {
	User UserSummaryDTO `json:"user"`
}

type AuthTokens struct {
	AccessToken  string
	RefreshToken string
	User         UserSummaryDTO
}
