package users

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

var ErrNotFound = errors.New("user not found")

type Repository interface {
	FindByID(ctx context.Context, userID uuid.UUID) (*models.User, error)
	FindActiveSubscriptionWithPlan(ctx context.Context, userID uuid.UUID) (*models.Subscription, *models.Plan, error)
	FindFreePlan(ctx context.Context) (*models.Plan, error)
	ListUserPayments(ctx context.Context, userID uuid.UUID) ([]models.Payment, error)
	UpdateFullName(ctx context.Context, userID uuid.UUID, fullName string, updatedAt time.Time) (*models.User, error)
	UpdatePasswordAndRevokeTokens(ctx context.Context, userID uuid.UUID, passwordHash string, now time.Time) error
	DeleteAccountCascade(ctx context.Context, userID uuid.UUID) ([]string, error)
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) FindByID(ctx context.Context, userID uuid.UUID) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).Where("id = ?", userID).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *gormRepository) FindActiveSubscriptionWithPlan(ctx context.Context, userID uuid.UUID) (*models.Subscription, *models.Plan, error) {
	var sub models.Subscription
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND status = ? AND (expires_at IS NULL OR expires_at > NOW())", userID, models.SubscriptionActive).
		Order("created_at DESC").
		First(&sub).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil, ErrNotFound
	}
	if err != nil {
		return nil, nil, err
	}

	var plan models.Plan
	if err := r.db.WithContext(ctx).Where("id = ?", sub.PlanID).First(&plan).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return &sub, nil, nil
		}
		return nil, nil, err
	}
	return &sub, &plan, nil
}

func (r *gormRepository) FindFreePlan(ctx context.Context) (*models.Plan, error) {
	var plan models.Plan
	err := r.db.WithContext(ctx).Where("code = ?", "free").First(&plan).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &plan, nil
}

func (r *gormRepository) ListUserPayments(ctx context.Context, userID uuid.UUID) ([]models.Payment, error) {
	var payments []models.Payment
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Limit(20).
		Find(&payments).Error
	return payments, err
}

func (r *gormRepository) UpdateFullName(ctx context.Context, userID uuid.UUID, fullName string, updatedAt time.Time) (*models.User, error) {
	res := r.db.WithContext(ctx).Model(&models.User{}).
		Where("id = ?", userID).
		Updates(map[string]any{
			"full_name":  fullName,
			"updated_at": updatedAt,
		})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, ErrNotFound
	}
	return r.FindByID(ctx, userID)
}

func (r *gormRepository) UpdatePasswordAndRevokeTokens(ctx context.Context, userID uuid.UUID, passwordHash string, now time.Time) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		res := tx.Model(&models.User{}).
			Where("id = ?", userID).
			Updates(map[string]any{
				"password_hash": passwordHash,
				"updated_at":    now,
			})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return ErrNotFound
		}

		if err := tx.Model(&models.RefreshToken{}).
			Where("user_id = ? AND revoked_at IS NULL", userID).
			Update("revoked_at", now).Error; err != nil {
			return err
		}
		return nil
	})
}

func (r *gormRepository) DeleteAccountCascade(ctx context.Context, userID uuid.UUID) ([]string, error) {
	var cvPaths []string

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var user models.User
		if err := tx.Where("id = ?", userID).First(&user).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return ErrNotFound
			}
			return err
		}

		if err := tx.Model(&models.CV{}).
			Where("user_id = ?", userID).
			Pluck("storage_path", &cvPaths).Error; err != nil {
			return err
		}

		if err := tx.Where("user_id = ?", userID).Delete(&models.RefreshToken{}).Error; err != nil {
			return err
		}

		// Delete applications first so applications.cv_id ON DELETE RESTRICT never blocks CV deletion.
		if err := tx.Where("user_id = ?", userID).Delete(&models.Application{}).Error; err != nil {
			return err
		}

		if err := tx.Where("user_id = ?", userID).Delete(&models.CV{}).Error; err != nil {
			return err
		}

		if err := tx.Where("id = ?", userID).Delete(&models.User{}).Error; err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return cvPaths, nil
}
