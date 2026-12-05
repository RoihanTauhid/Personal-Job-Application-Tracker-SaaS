package users

import (
	"context"
	"errors"
	"log/slog"
	"strings"
	"time"

	"github.com/google/uuid"

	"personal-job-tracker/internal/platform/storage"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/security"
)

type Service interface {
	GetProfile(ctx context.Context, userID uuid.UUID) (*ProfileDTO, error)
	GetSubscription(ctx context.Context, userID uuid.UUID) (*MySubscriptionDTO, error)
	UpdateProfile(ctx context.Context, userID uuid.UUID, req UpdateProfileRequest) (*UpdateProfileResponseDTO, error)
	ChangePassword(ctx context.Context, userID uuid.UUID, req ChangePasswordRequest) error
	DeleteAccount(ctx context.Context, userID uuid.UUID, req DeleteAccountRequest) error
}

type service struct {
	repo    Repository
	storage storage.Storage
	log     *slog.Logger
}

func NewService(repo Repository, store storage.Storage, log *slog.Logger) Service {
	return &service{repo: repo, storage: store, log: log}
}

func (s *service) GetProfile(ctx context.Context, userID uuid.UUID) (*ProfileDTO, error) {
	user, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.NotFound("User not found")
		}
		return nil, apperrors.Internal(err)
	}

	planCode := "free"
	planName := "Free"
	if _, plan, err := s.repo.FindActiveSubscriptionWithPlan(ctx, userID); err == nil && plan != nil {
		planCode = plan.Code
		planName = plan.Name
	}

	return &ProfileDTO{
		ID:            user.ID,
		FullName:      user.FullName,
		Email:         user.Email,
		Role:          user.Role,
		AccountStatus: user.AccountStatus,
		PlanCode:      planCode,
		PlanName:      planName,
		CreatedAt:     user.CreatedAt,
	}, nil
}

func (s *service) GetSubscription(ctx context.Context, userID uuid.UUID) (*MySubscriptionDTO, error) {
	sub, plan, err := s.repo.FindActiveSubscriptionWithPlan(ctx, userID)
	if err != nil && !errors.Is(err, ErrNotFound) {
		return nil, apperrors.Internal(err)
	}

	if plan == nil {
		freePlan, fErr := s.repo.FindFreePlan(ctx)
		if fErr != nil && !errors.Is(fErr, ErrNotFound) {
			return nil, apperrors.Internal(fErr)
		}
		plan = freePlan
	}

	payments, err := s.repo.ListUserPayments(ctx, userID)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	paymentDTOs := make([]MyPaymentDTO, 0, len(payments))
	for _, p := range payments {
		paymentDTOs = append(paymentDTOs, MyPaymentDTO{
			ID:                    p.ID,
			PaymentGateway:        p.PaymentGateway,
			ExternalTransactionID: p.ExternalTransactionID,
			Amount:                p.Amount,
			Status:                p.Status,
			PaidAt:                p.PaidAt,
			CreatedAt:             p.CreatedAt,
		})
	}

	dto := &MySubscriptionDTO{
		PlanCode:      "free",
		PlanName:      "Free",
		BillingPeriod: "free",
		Status:        "Active",
		Payments:      paymentDTOs,
	}

	if plan != nil {
		dto.PlanID = &plan.ID
		dto.PlanCode = plan.Code
		dto.PlanName = plan.Name
		dto.Price = plan.Price
		dto.BillingPeriod = plan.BillingPeriod
		dto.MaxActiveApplications = plan.MaxActiveApplications
		dto.MaxCVs = plan.MaxCVs
		dto.AIMonthlyQuota = plan.AIMonthlyQuota
	}

	if sub != nil {
		dto.SubscriptionID = &sub.ID
		dto.Status = sub.Status
		dto.StartedAt = &sub.StartedAt
		dto.ExpiresAt = sub.ExpiresAt
		dto.AutoRenew = sub.AutoRenew
	}

	return dto, nil
}

func (s *service) UpdateProfile(ctx context.Context, userID uuid.UUID, req UpdateProfileRequest) (*UpdateProfileResponseDTO, error) {
	trimmed := strings.TrimSpace(req.FullName)
	if len(trimmed) < 2 || len(trimmed) > 100 {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"full_name": "Full name must be between 2 and 100 characters",
		})
	}

	updated, err := s.repo.UpdateFullName(ctx, userID, trimmed, time.Now().UTC())
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.NotFound("User not found")
		}
		return nil, apperrors.Internal(err)
	}

	return &UpdateProfileResponseDTO{
		ID:            updated.ID,
		FullName:      updated.FullName,
		Email:         updated.Email,
		Role:          updated.Role,
		AccountStatus: updated.AccountStatus,
	}, nil
}

func (s *service) ChangePassword(ctx context.Context, userID uuid.UUID, req ChangePasswordRequest) error {
	user, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("User not found")
		}
		return apperrors.Internal(err)
	}

	ok, err := security.VerifyPassword(req.CurrentPassword, user.PasswordHash)
	if err != nil || !ok {
		return apperrors.Validation("Validation failed", map[string]string{
			"current_password": "Current password is incorrect",
		})
	}

	if req.CurrentPassword == req.NewPassword {
		return apperrors.Validation("Validation failed", map[string]string{
			"new_password": "New password must be different from current password",
		})
	}

	newHash, err := security.HashPassword(req.NewPassword)
	if err != nil {
		return apperrors.Internal(err)
	}

	if err := s.repo.UpdatePasswordAndRevokeTokens(ctx, userID, newHash, time.Now().UTC()); err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("User not found")
		}
		return apperrors.Internal(err)
	}

	return nil
}

func (s *service) DeleteAccount(ctx context.Context, userID uuid.UUID, req DeleteAccountRequest) error {
	if strings.TrimSpace(req.Confirmation) != "DELETE" {
		return apperrors.Validation("Validation failed", map[string]string{
			"confirmation": `Please type "DELETE" to confirm account deletion`,
		})
	}

	cvPaths, err := s.repo.DeleteAccountCascade(ctx, userID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("User not found")
		}
		return apperrors.Internal(err)
	}

	if err := s.storage.DeleteUserDir(userID.String()); err != nil {
		s.log.Warn("failed to remove user cv directory after account deletion, scheduling retry",
			"user_id", userID.String(), "error", err)
		go s.retryCleanupUserFiles(userID.String(), cvPaths)
	} else {
		s.log.Info("user account and cv files permanently deleted",
			"user_id", userID.String(), "cv_count", len(cvPaths))
	}

	return nil
}

func (s *service) retryCleanupUserFiles(userID string, cvPaths []string) {
	backoffs := []time.Duration{2 * time.Second, 10 * time.Second, 30 * time.Second}
	for _, wait := range backoffs {
		time.Sleep(wait)
		for _, p := range cvPaths {
			_ = s.storage.Delete(p)
		}
		if err := s.storage.DeleteUserDir(userID); err == nil {
			s.log.Info("retry cleanup succeeded for deleted user", "user_id", userID)
			return
		}
	}
	s.log.Error("failed to cleanup deleted user cv directory after retries", "user_id", userID)
}
