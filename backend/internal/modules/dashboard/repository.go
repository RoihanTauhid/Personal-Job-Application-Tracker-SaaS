package dashboard

import (
	"context"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
)

type SummaryCounts struct {
	TotalApplications  int64
	ActiveApplications int64
	Interviews         int64
	Offering           int64
	Accepted           int64
	Rejected           int64
}

type Repository interface {
	GetSummaryCounts(ctx context.Context, userID uuid.UUID) (SummaryCounts, error)
	GetLatestApplications(ctx context.Context, userID uuid.UUID, limit int) ([]models.Application, error)
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) GetSummaryCounts(ctx context.Context, userID uuid.UUID) (SummaryCounts, error) {
	var counts SummaryCounts
	query := `
		SELECT
			COUNT(*) AS total_applications,
			COUNT(*) FILTER (WHERE status IN ('Applied', 'Screening', 'Assessment', 'Interview', 'Offering')) AS active_applications,
			COUNT(*) FILTER (WHERE status = 'Interview') AS interviews,
			COUNT(*) FILTER (WHERE status = 'Offering') AS offering,
			COUNT(*) FILTER (WHERE status = 'Accepted') AS accepted,
			COUNT(*) FILTER (WHERE status = 'Rejected') AS rejected
		FROM applications
		WHERE user_id = ? AND deleted_at IS NULL
	`
	err := r.db.WithContext(ctx).Raw(query, userID).Scan(&counts).Error
	return counts, err
}

func (r *gormRepository) GetLatestApplications(ctx context.Context, userID uuid.UUID, limit int) ([]models.Application, error) {
	var items []models.Application
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Order("updated_at DESC, created_at DESC").
		Limit(limit).
		Find(&items).Error
	return items, err
}
