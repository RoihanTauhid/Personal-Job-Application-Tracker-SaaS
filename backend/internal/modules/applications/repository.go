package applications

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

var ErrNotFound = errors.New("application not found")
var ErrCVNotFound = errors.New("cv not found")

type Repository interface {
	List(ctx context.Context, userID uuid.UUID, q ListApplicationsQuery) ([]models.Application, int64, error)
	FindByID(ctx context.Context, userID, appID uuid.UUID) (*models.Application, error)
	FindCVByIDAndUser(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error)
	CreateWithHistory(ctx context.Context, app *models.Application, history *models.ApplicationStatusHistory) error
	UpdateWithOptionalHistory(ctx context.Context, app *models.Application, history *models.ApplicationStatusHistory) error
	SoftDelete(ctx context.Context, userID, appID uuid.UUID, deletedAt time.Time) error
	ListHistory(ctx context.Context, appID uuid.UUID) ([]models.ApplicationStatusHistory, error)
	ListTrash(ctx context.Context, userID uuid.UUID, q TrashListQuery) ([]models.Application, int64, error)
	FindTrashedByID(ctx context.Context, userID, appID uuid.UUID) (*models.Application, error)
	Restore(ctx context.Context, userID, appID uuid.UUID, updatedAt time.Time) error
	PermanentDelete(ctx context.Context, userID, appID uuid.UUID) error
	PurgeExpiredTrash(ctx context.Context, cutoff time.Time) (int64, error)
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) List(ctx context.Context, userID uuid.UUID, q ListApplicationsQuery) ([]models.Application, int64, error) {
	tx := r.db.WithContext(ctx).Model(&models.Application{}).
		Where("user_id = ? AND deleted_at IS NULL", userID)

	if s := strings.TrimSpace(q.Search); s != "" {
		like := "%" + s + "%"
		tx = tx.Where("(company_name ILIKE ? OR job_position ILIKE ?)", like, like)
	}
	if q.Status != "" {
		tx = tx.Where("status = ?", q.Status)
	}
	if q.WorkLocation != "" {
		tx = tx.Where("work_location = ?", q.WorkLocation)
	}
	if q.EmploymentType != "" {
		tx = tx.Where("employment_type = ?", q.EmploymentType)
	}

	var total int64
	if err := tx.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var items []models.Application
	offset := (q.Page - 1) * q.Limit
	if err := tx.Order("updated_at DESC, created_at DESC").
		Limit(q.Limit).
		Offset(offset).
		Find(&items).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

func (r *gormRepository) FindByID(ctx context.Context, userID, appID uuid.UUID) (*models.Application, error) {
	var app models.Application
	err := r.db.WithContext(ctx).
		Where("id = ? AND user_id = ? AND deleted_at IS NULL", appID, userID).
		First(&app).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &app, nil
}

func (r *gormRepository) FindCVByIDAndUser(ctx context.Context, userID, cvID uuid.UUID) (*models.CV, error) {
	var cv models.CV
	err := r.db.WithContext(ctx).
		Where("id = ? AND user_id = ?", cvID, userID).
		First(&cv).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrCVNotFound
	}
	if err != nil {
		return nil, err
	}
	return &cv, nil
}

func (r *gormRepository) CreateWithHistory(ctx context.Context, app *models.Application, history *models.ApplicationStatusHistory) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(app).Error; err != nil {
			return err
		}
		history.ApplicationID = app.ID
		if err := tx.Create(history).Error; err != nil {
			return err
		}
		return nil
	})
}

func (r *gormRepository) UpdateWithOptionalHistory(ctx context.Context, app *models.Application, history *models.ApplicationStatusHistory) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(app).Error; err != nil {
			return err
		}
		if history != nil {
			if err := tx.Create(history).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *gormRepository) SoftDelete(ctx context.Context, userID, appID uuid.UUID, deletedAt time.Time) error {
	res := r.db.WithContext(ctx).Model(&models.Application{}).
		Where("id = ? AND user_id = ? AND deleted_at IS NULL", appID, userID).
		Updates(map[string]any{
			"deleted_at": deletedAt,
			"updated_at": deletedAt,
		})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *gormRepository) ListHistory(ctx context.Context, appID uuid.UUID) ([]models.ApplicationStatusHistory, error) {
	var items []models.ApplicationStatusHistory
	err := r.db.WithContext(ctx).
		Where("application_id = ?", appID).
		Order("changed_at DESC").
		Find(&items).Error
	return items, err
}

func (r *gormRepository) ListTrash(ctx context.Context, userID uuid.UUID, q TrashListQuery) ([]models.Application, int64, error) {
	tx := r.db.WithContext(ctx).Model(&models.Application{}).
		Where("user_id = ? AND deleted_at IS NOT NULL", userID)

	if s := strings.TrimSpace(q.Search); s != "" {
		like := "%" + s + "%"
		tx = tx.Where("(company_name ILIKE ? OR job_position ILIKE ?)", like, like)
	}

	var total int64
	if err := tx.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var items []models.Application
	offset := (q.Page - 1) * q.Limit
	if err := tx.Order("deleted_at DESC").
		Limit(q.Limit).
		Offset(offset).
		Find(&items).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

func (r *gormRepository) FindTrashedByID(ctx context.Context, userID, appID uuid.UUID) (*models.Application, error) {
	var app models.Application
	err := r.db.WithContext(ctx).
		Where("id = ? AND user_id = ? AND deleted_at IS NOT NULL", appID, userID).
		First(&app).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &app, nil
}

func (r *gormRepository) Restore(ctx context.Context, userID, appID uuid.UUID, updatedAt time.Time) error {
	res := r.db.WithContext(ctx).Model(&models.Application{}).
		Where("id = ? AND user_id = ? AND deleted_at IS NOT NULL", appID, userID).
		Updates(map[string]any{
			"deleted_at": nil,
			"updated_at": updatedAt,
		})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *gormRepository) PermanentDelete(ctx context.Context, userID, appID uuid.UUID) error {
	res := r.db.WithContext(ctx).
		Where("id = ? AND user_id = ? AND deleted_at IS NOT NULL", appID, userID).
		Delete(&models.Application{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *gormRepository) PurgeExpiredTrash(ctx context.Context, cutoff time.Time) (int64, error) {
	res := r.db.WithContext(ctx).
		Where("deleted_at IS NOT NULL AND deleted_at <= ?", cutoff).
		Delete(&models.Application{})
	return res.RowsAffected, res.Error
}
