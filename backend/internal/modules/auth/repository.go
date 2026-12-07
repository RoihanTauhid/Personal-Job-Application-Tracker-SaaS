package auth

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

var ErrNotFound = errors.New("record not found")

type Repository interface {
	CreateUser(ctx context.Context, user *models.User) error
	FindUserByEmail(ctx context.Context, email string) (*models.User, error)
	FindUserByID(ctx context.Context, id uuid.UUID) (*models.User, error)
	CreateRefreshToken(ctx context.Context, token *models.RefreshToken) error
	FindRefreshTokenByHash(ctx context.Context, tokenHash string) (*models.RefreshToken, error)
	RotateRefreshToken(ctx context.Context, oldTokenID uuid.UUID, newToken *models.RefreshToken) error
	RevokeRefreshTokenByHash(ctx context.Context, tokenHash string, revokedAt time.Time) error
	RevokeAllUserTokens(ctx context.Context, userID uuid.UUID, revokedAt time.Time) error
	CreateOTP(ctx context.Context, otp *models.EmailVerificationOTP) error
	FindLatestOTPByUserID(ctx context.Context, userID uuid.UUID) (*models.EmailVerificationOTP, error)
	IncrementOTPAttempts(ctx context.Context, otpID uuid.UUID) error
	ConsumeOTPAndVerifyUser(ctx context.Context, otpID, userID uuid.UUID, verifiedAt time.Time) error
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) CreateUser(ctx context.Context, user *models.User) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(user).Error; err != nil {
			return err
		}

		// Automatically provision the default Free subscription for every new user if seeded.
		var freePlan models.Plan
		if err := tx.Where("code = ? AND is_active = true", "free").First(&freePlan).Error; err == nil {
			sub := models.Subscription{
				ID:        uuid.New(),
				UserID:    user.ID,
				PlanID:    freePlan.ID,
				Status:    models.SubscriptionActive,
				StartedAt: time.Now().UTC(),
				AutoRenew: false,
			}
			if err := tx.Create(&sub).Error; err != nil {
				return err
			}
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}

		return nil
	})
}

func (r *gormRepository) FindUserByEmail(ctx context.Context, email string) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).Where("email = ?", email).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *gormRepository) FindUserByID(ctx context.Context, id uuid.UUID) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *gormRepository) CreateRefreshToken(ctx context.Context, token *models.RefreshToken) error {
	return r.db.WithContext(ctx).Create(token).Error
}

func (r *gormRepository) FindRefreshTokenByHash(ctx context.Context, tokenHash string) (*models.RefreshToken, error) {
	var rt models.RefreshToken
	err := r.db.WithContext(ctx).Where("token_hash = ?", tokenHash).First(&rt).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &rt, nil
}

func (r *gormRepository) RotateRefreshToken(ctx context.Context, oldTokenID uuid.UUID, newToken *models.RefreshToken) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(newToken).Error; err != nil {
			return err
		}
		now := time.Now().UTC()
		res := tx.Model(&models.RefreshToken{}).
			Where("id = ? AND revoked_at IS NULL", oldTokenID).
			Updates(map[string]any{
				"revoked_at":     now,
				"replaced_by_id": newToken.ID,
			})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return errors.New("refresh token already revoked")
		}
		return nil
	})
}

func (r *gormRepository) RevokeRefreshTokenByHash(ctx context.Context, tokenHash string, revokedAt time.Time) error {
	return r.db.WithContext(ctx).Model(&models.RefreshToken{}).
		Where("token_hash = ? AND revoked_at IS NULL", tokenHash).
		Update("revoked_at", revokedAt).Error
}

func (r *gormRepository) RevokeAllUserTokens(ctx context.Context, userID uuid.UUID, revokedAt time.Time) error {
	return r.db.WithContext(ctx).Model(&models.RefreshToken{}).
		Where("user_id = ? AND revoked_at IS NULL", userID).
		Update("revoked_at", revokedAt).Error
}

func (r *gormRepository) CreateOTP(ctx context.Context, otp *models.EmailVerificationOTP) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		now := time.Now().UTC()
		if err := tx.Model(&models.EmailVerificationOTP{}).
			Where("user_id = ? AND consumed_at IS NULL", otp.UserID).
			Update("consumed_at", now).Error; err != nil {
			return err
		}
		return tx.Create(otp).Error
	})
}

func (r *gormRepository) FindLatestOTPByUserID(ctx context.Context, userID uuid.UUID) (*models.EmailVerificationOTP, error) {
	var otp models.EmailVerificationOTP
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		First(&otp).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &otp, nil
}

func (r *gormRepository) IncrementOTPAttempts(ctx context.Context, otpID uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&models.EmailVerificationOTP{}).
		Where("id = ?", otpID).
		Update("attempts", gorm.Expr("attempts + 1")).Error
}

func (r *gormRepository) ConsumeOTPAndVerifyUser(ctx context.Context, otpID, userID uuid.UUID, verifiedAt time.Time) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&models.EmailVerificationOTP{}).
			Where("id = ?", otpID).
			Update("consumed_at", verifiedAt).Error; err != nil {
			return err
		}
		return tx.Model(&models.User{}).
			Where("id = ?", userID).
			Updates(map[string]any{
				"email_verified":    true,
				"email_verified_at": verifiedAt,
				"updated_at":        verifiedAt,
			}).Error
	})
}
