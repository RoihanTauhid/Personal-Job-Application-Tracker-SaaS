package auth

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/models"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/security"
	"personal-job-tracker/internal/shared/validator"
)

type Service interface {
	Register(ctx context.Context, req RegisterRequest) (*UserSummaryDTO, error)
	Login(ctx context.Context, req LoginRequest) (*AuthTokens, error)
	Refresh(ctx context.Context, rawRefreshToken string) (*AuthTokens, error)
	Logout(ctx context.Context, rawRefreshToken string) error
}

type service struct {
	repo Repository
	cfg  *config.Config
}

func NewService(repo Repository, cfg *config.Config) Service {
	return &service{repo: repo, cfg: cfg}
}

func (s *service) Register(ctx context.Context, req RegisterRequest) (*UserSummaryDTO, error) {
	fullName := strings.TrimSpace(req.FullName)
	email := validator.NormalizeEmail(req.Email)

	if len(fullName) < 2 {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"full_name": "full_name must be at least 2 characters",
		})
	}

	existing, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil && !errors.Is(err, ErrNotFound) {
		return nil, apperrors.Internal(err)
	}
	if existing != nil {
		return nil, apperrors.Conflict("An account with this email already exists")
	}

	hash, err := security.HashPassword(req.Password)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	user := &models.User{
		ID:            uuid.New(),
		FullName:      fullName,
		Email:         email,
		PasswordHash:  hash,
		Role:          models.RoleUser,
		AccountStatus: models.AccountStatusActive,
	}

	if err := s.repo.CreateUser(ctx, user); err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, apperrors.Conflict("An account with this email already exists")
		}
		return nil, apperrors.Internal(err)
	}

	return &UserSummaryDTO{
		ID:            user.ID,
		FullName:      user.FullName,
		Email:         user.Email,
		Role:          user.Role,
		AccountStatus: user.AccountStatus,
	}, nil
}

func (s *service) Login(ctx context.Context, req LoginRequest) (*AuthTokens, error) {
	email := validator.NormalizeEmail(req.Email)

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.Unauthorized("Invalid email or password")
		}
		return nil, apperrors.Internal(err)
	}

	ok, err := security.VerifyPassword(req.Password, user.PasswordHash)
	if err != nil || !ok {
		return nil, apperrors.Unauthorized("Invalid email or password")
	}

	if user.AccountStatus != models.AccountStatusActive {
		return nil, apperrors.Forbidden("Account has been suspended")
	}

	accessToken, err := security.GenerateAccessToken(user.ID, user.Email, s.cfg.JWTAccessSecret, s.cfg.JWTAccessTTL)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	refreshToken, tokenID, expiresAt, err := security.GenerateRefreshToken(user.ID, s.cfg.JWTRefreshSecret, s.cfg.JWTRefreshTTL)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	rtRecord := &models.RefreshToken{
		ID:        tokenID,
		UserID:    user.ID,
		TokenHash: security.HashToken(refreshToken),
		ExpiresAt: expiresAt,
	}
	if err := s.repo.CreateRefreshToken(ctx, rtRecord); err != nil {
		return nil, apperrors.Internal(err)
	}

	return &AuthTokens{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User: UserSummaryDTO{
			ID:            user.ID,
			FullName:      user.FullName,
			Email:         user.Email,
			Role:          user.Role,
			AccountStatus: user.AccountStatus,
		},
	}, nil
}

func (s *service) Refresh(ctx context.Context, rawRefreshToken string) (*AuthTokens, error) {
	if rawRefreshToken == "" {
		return nil, apperrors.Unauthorized("Refresh token is missing")
	}

	claims, err := security.ParseToken(rawRefreshToken, s.cfg.JWTRefreshSecret, security.TokenTypeRefresh)
	if err != nil {
		return nil, apperrors.Unauthorized("Invalid or expired refresh token")
	}

	userID, err := uuid.Parse(claims.Subject)
	if err != nil {
		return nil, apperrors.Unauthorized("Invalid refresh token subject")
	}

	tokenHash := security.HashToken(rawRefreshToken)
	storedToken, err := s.repo.FindRefreshTokenByHash(ctx, tokenHash)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.Unauthorized("Refresh token not recognized")
		}
		return nil, apperrors.Internal(err)
	}

	now := time.Now().UTC()
	if storedToken.RevokedAt != nil {
		// Refresh token reuse detected: revoke all active sessions for this user.
		_ = s.repo.RevokeAllUserTokens(ctx, storedToken.UserID, now)
		return nil, apperrors.Unauthorized("Refresh token has been revoked")
	}

	if now.After(storedToken.ExpiresAt) {
		return nil, apperrors.Unauthorized("Refresh token expired")
	}

	user, err := s.repo.FindUserByID(ctx, userID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.Unauthorized("User account no longer exists")
		}
		return nil, apperrors.Internal(err)
	}

	if user.AccountStatus != models.AccountStatusActive {
		return nil, apperrors.Forbidden("Account has been suspended")
	}

	newAccessToken, err := security.GenerateAccessToken(user.ID, user.Email, s.cfg.JWTAccessSecret, s.cfg.JWTAccessTTL)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	newRefreshToken, newTokenID, newExpiresAt, err := security.GenerateRefreshToken(user.ID, s.cfg.JWTRefreshSecret, s.cfg.JWTRefreshTTL)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	newRecord := &models.RefreshToken{
		ID:        newTokenID,
		UserID:    user.ID,
		TokenHash: security.HashToken(newRefreshToken),
		ExpiresAt: newExpiresAt,
	}

	if err := s.repo.RotateRefreshToken(ctx, storedToken.ID, newRecord); err != nil {
		return nil, apperrors.Unauthorized("Refresh token could not be rotated")
	}

	return &AuthTokens{
		AccessToken:  newAccessToken,
		RefreshToken: newRefreshToken,
		User: UserSummaryDTO{
			ID:            user.ID,
			FullName:      user.FullName,
			Email:         user.Email,
			Role:          user.Role,
			AccountStatus: user.AccountStatus,
		},
	}, nil
}

func (s *service) Logout(ctx context.Context, rawRefreshToken string) error {
	if rawRefreshToken == "" {
		return nil
	}
	tokenHash := security.HashToken(rawRefreshToken)
	if err := s.repo.RevokeRefreshTokenByHash(ctx, tokenHash, time.Now().UTC()); err != nil {
		return apperrors.Internal(err)
	}
	return nil
}
