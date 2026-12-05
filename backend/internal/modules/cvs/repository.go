package cvs

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

var ErrNotFound = errors.New("cv not found")

type Repository interface {
	Create(ctx context.Context, cv *models.CV) error
	ListByUser(ctx context.Context, userID uuid.UUID) ([]models.CV, error)
	FindByIDAndUser(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error)
	DeleteWithSnapshot(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error)
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) Create(ctx context.Context, cv *models.CV) error {
	return r.db.WithContext(ctx).Create(cv).Error
}

func (r *gormRepository) ListByUser(ctx context.Context, userID uuid.UUID) ([]models.CV, error) {
	var list []models.CV
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Find(&list).Error
	return list, err
}

func (r *gormRepository) FindByIDAndUser(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error) {
	var cv models.CV
	err := r.db.WithContext(ctx).
		Where("id = ? AND user_id = ?", cvID, userID).
		First(&cv).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &cv, nil
}

func (r *gormRepository) DeleteWithSnapshot(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error) {
	var deletedCV models.CV

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id = ? AND user_id = ?", cvID, userID).First(&deletedCV).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return ErrNotFound
			}
			return err
		}

		// Preserve snapshot label on all linked applications before clearing cv_id (FK RESTRICT).
		if err := tx.Model(&models.Application{}).
			Where("user_id = ? AND cv_id = ?", userID, cvID).
			Updates(map[string]any{
				"cv_name_snapshot": deletedCV.Label,
				"cv_id":            nil,
				"updated_at":       time.Now().UTC(),
			}).Error; err != nil {
			return err
		}

		if err := tx.Where("id = ? AND user_id = ?", cvID, userID).Delete(&models.CV{}).Error; err != nil {
			return err
		}

		return nil
	})
	if err != nil {
		return nil, err
	}
	return &deletedCV, nil
}
