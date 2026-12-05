package dashboard

import (
	"context"

	"github.com/google/uuid"

	apperrors "personal-job-tracker/internal/shared/errors"
)

type Service interface {
	GetSummary(ctx context.Context, userID uuid.UUID) (*DashboardDTO, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetSummary(ctx context.Context, userID uuid.UUID) (*DashboardDTO, error) {
	counts, err := s.repo.GetSummaryCounts(ctx, userID)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	latestApps, err := s.repo.GetLatestApplications(ctx, userID, 5)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	latestDTOs := make([]LatestApplicationDTO, 0, len(latestApps))
	for _, app := range latestApps {
		var appliedAtStr *string
		if app.AppliedAt != nil {
			formatted := app.AppliedAt.Format("2006-01-02")
			appliedAtStr = &formatted
		}
		latestDTOs = append(latestDTOs, LatestApplicationDTO{
			ID:             app.ID,
			CompanyName:    app.CompanyName,
			JobPosition:    app.JobPosition,
			AppliedAt:      appliedAtStr,
			WorkLocation:   app.WorkLocation,
			EmploymentType: app.EmploymentType,
			Status:         app.Status,
			UpdatedAt:      app.UpdatedAt,
		})
	}

	return &DashboardDTO{
		TotalApplications:  counts.TotalApplications,
		ActiveApplications: counts.ActiveApplications,
		Interviews:         counts.Interviews,
		Offering:           counts.Offering,
		Accepted:           counts.Accepted,
		Rejected:           counts.Rejected,
		LatestApplications: latestDTOs,
	}, nil
}
