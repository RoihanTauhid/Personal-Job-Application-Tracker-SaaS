package auth

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/platform/mailer"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/security"
	"personal-job-tracker/internal/shared/validator"
)

const (
	otpMaxAttempts     = 5
	otpResendCooldown  = 60 * time.Second
)

type Service interface {
	Register(ctx context.Context, req RegisterRequest) (*UserSummaryDTO, error)
	Login(ctx context.Context, req LoginRequest) (*AuthTokens, error)
	VerifyOTP(ctx context.Context, req VerifyOTPRequest) error
	ResendOTP(ctx context.Context, req ResendOTPRequest) error
	Refresh(ctx context.Context, rawRefreshToken string) (*AuthTokens, error)
	Logout(ctx context.Context, rawRefreshToken string) error
}

type service struct {
	repo   Repository
	cfg    *config.Config
	mailer mailer.Mailer
}

func NewService(repo Repository, cfg *config.Config, mail mailer.Mailer) Service {
	return &service{repo: repo, cfg: cfg, mailer: mail}
}

func generateSixDigitOTP() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

func (s *service) issueAndSendOTP(ctx context.Context, user *models.User) error {
	code, err := generateSixDigitOTP()
	if err != nil {
		return apperrors.Internal(err)
	}

	ttl := s.cfg.OTPTTLMinutes
	if ttl <= 0 {
		ttl = 10
	}

	now := time.Now().UTC()
	otp := &models.EmailVerificationOTP{
		ID:        uuid.New(),
		UserID:    user.ID,
		CodeHash:  security.HashToken(code),
		ExpiresAt: now.Add(time.Duration(ttl) * time.Minute),
		CreatedAt: now,
	}
	if err := s.repo.CreateOTP(ctx, otp); err != nil {
		return apperrors.Internal(err)
	}

	if s.mailer != nil {
		if err := s.mailer.SendVerificationOTP(ctx, user.Email, user.FullName, code, ttl); err != nil {
			return apperrors.Internal(err)
		}
	}
	return nil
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

	now := time.Now().UTC()
	var verifiedAt *time.Time
	if !s.cfg.EmailVerificationRequired {
		verifiedAt = &now
	}

	user := &models.User{
		ID:              uuid.New(),
		FullName:        fullName,
		Email:           email,
		PasswordHash:    hash,
		Role:            models.RoleUser,
		AccountStatus:   models.AccountStatusActive,
		EmailVerified:   !s.cfg.EmailVerificationRequired,
		EmailVerifiedAt: verifiedAt,
	}

	if err := s.repo.CreateUser(ctx, user); err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, apperrors.Conflict("An account with this email already exists")
		}
		return nil, apperrors.Internal(err)
	}

	if s.cfg.EmailVerificationRequired {
		if err := s.issueAndSendOTP(ctx, user); err != nil {
			return nil, err
		}
	}

	return &UserSummaryDTO{
		ID:                   user.ID,
		FullName:             user.FullName,
		Email:                user.Email,
		Role:                 user.Role,
		AccountStatus:        user.AccountStatus,
		EmailVerified:        user.EmailVerified,
		RequiresVerification: s.cfg.EmailVerificationRequired,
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

	if s.cfg.EmailVerificationRequired && !user.EmailVerified {
		return nil, apperrors.ForbiddenCode(
			"EMAIL_NOT_VERIFIED",
			"Email Anda belum diverifikasi. Masukkan kode OTP yang dikirim ke email Anda.",
		)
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
			EmailVerified: user.EmailVerified,
		},
	}, nil
}

func (s *service) VerifyOTP(ctx context.Context, req VerifyOTPRequest) error {
	email := validator.NormalizeEmail(req.Email)
	code := strings.TrimSpace(req.Code)
	if len(code) != 6 {
		return apperrors.Validation("Validasi gagal", map[string]string{
			"code": "Kode OTP harus terdiri dari 6 digit angka",
		})
	}

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.BadRequest("Kode OTP tidak valid atau sudah kedaluwarsa")
		}
		return apperrors.Internal(err)
	}

	if user.EmailVerified {
		return nil
	}

	otp, err := s.repo.FindLatestOTPByUserID(ctx, user.ID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.BadRequest("Kode OTP tidak ditemukan. Silakan kirim ulang kode.")
		}
		return apperrors.Internal(err)
	}

	if otp.ConsumedAt != nil {
		return apperrors.BadRequest("Kode OTP sudah digunakan. Silakan kirim ulang kode baru.")
	}

	now := time.Now().UTC()
	if now.After(otp.ExpiresAt) {
		return apperrors.BadRequest("Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode baru.")
	}

	if otp.Attempts >= otpMaxAttempts {
		return apperrors.TooManyRequests("Terlalu banyak percobaan kode OTP salah. Silakan kirim ulang kode baru.")
	}

	expectedHash := security.HashToken(code)
	if subtle.ConstantTimeCompare([]byte(expectedHash), []byte(otp.CodeHash)) != 1 {
		_ = s.repo.IncrementOTPAttempts(ctx, otp.ID)
		return apperrors.BadRequest("Kode OTP yang Anda masukkan salah.")
	}

	if err := s.repo.ConsumeOTPAndVerifyUser(ctx, otp.ID, user.ID, now); err != nil {
		return apperrors.Internal(err)
	}
	return nil
}

func (s *service) ResendOTP(ctx context.Context, req ResendOTPRequest) error {
	email := validator.NormalizeEmail(req.Email)
	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil
		}
		return apperrors.Internal(err)
	}

	if user.EmailVerified {
		return nil
	}

	latest, err := s.repo.FindLatestOTPByUserID(ctx, user.ID)
	if err != nil && !errors.Is(err, ErrNotFound) {
		return apperrors.Internal(err)
	}
	if latest != nil && time.Since(latest.CreatedAt) < otpResendCooldown {
		return apperrors.TooManyRequests("Tunggu 60 detik sebelum mengirim ulang kode OTP.")
	}

	return s.issueAndSendOTP(ctx, user)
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

	if s.cfg.EmailVerificationRequired && !user.EmailVerified {
		return nil, apperrors.ForbiddenCode(
			"EMAIL_NOT_VERIFIED",
			"Email Anda belum diverifikasi. Masukkan kode OTP yang dikirim ke email Anda.",
		)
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
			EmailVerified: user.EmailVerified,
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
