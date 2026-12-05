package applications

import (
	"context"
	"errors"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"

	"personal-job-tracker/internal/models"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/response"
)

type Service interface {
	List(ctx context.Context, userID uuid.UUID, q ListApplicationsQuery) ([]ApplicationListItemDTO, response.Meta, error)
	GetByID(ctx context.Context, userID, appID uuid.UUID) (*ApplicationDetailDTO, error)
	Create(ctx context.Context, userID uuid.UUID, req CreateApplicationRequest) (*ApplicationDetailDTO, error)
	Update(ctx context.Context, userID, appID uuid.UUID, req UpdateApplicationRequest) (*ApplicationDetailDTO, error)
	SoftDelete(ctx context.Context, userID, appID uuid.UUID) error
	ListHistory(ctx context.Context, userID, appID uuid.UUID) ([]StatusHistoryDTO, error)
	ListTrash(ctx context.Context, userID uuid.UUID, q TrashListQuery) ([]TrashItemDTO, response.Meta, error)
	Restore(ctx context.Context, userID, appID uuid.UUID) error
	PermanentDelete(ctx context.Context, userID, appID uuid.UUID) error
	PurgeExpiredTrash(ctx context.Context, retentionDays int) (int64, error)
}

type service struct {
	repo          Repository
	retentionDays int
}

func NewService(repo Repository, retentionDays ...int) Service {
	days := 30
	if len(retentionDays) > 0 && retentionDays[0] > 0 {
		days = retentionDays[0]
	}
	return &service{repo: repo, retentionDays: days}
}

func (s *service) List(ctx context.Context, userID uuid.UUID, q ListApplicationsQuery) ([]ApplicationListItemDTO, response.Meta, error) {
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Limit < 1 {
		q.Limit = 10
	}
	if q.Limit > 100 {
		q.Limit = 100
	}

	if q.Status != "" && !models.IsValidStatus(q.Status) {
		return nil, response.Meta{}, apperrors.Validation("Validation failed", map[string]string{
			"status": "Invalid status filter",
		})
	}
	if q.WorkLocation != "" && !models.IsValidWorkLocation(q.WorkLocation) {
		return nil, response.Meta{}, apperrors.Validation("Validation failed", map[string]string{
			"work_location": "Invalid work_location filter",
		})
	}
	if q.EmploymentType != "" && !models.IsValidEmploymentType(q.EmploymentType) {
		return nil, response.Meta{}, apperrors.Validation("Validation failed", map[string]string{
			"employment_type": "Invalid employment_type filter",
		})
	}

	items, total, err := s.repo.List(ctx, userID, q)
	if err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	dtos := make([]ApplicationListItemDTO, 0, len(items))
	for i := range items {
		dtos = append(dtos, toListItemDTO(&items[i]))
	}

	totalPages := int(math.Ceil(float64(total) / float64(q.Limit)))
	if totalPages == 0 {
		totalPages = 1
	}

	meta := response.Meta{
		Page:       q.Page,
		Limit:      q.Limit,
		Total:      total,
		TotalPages: totalPages,
	}
	return dtos, meta, nil
}

func (s *service) GetByID(ctx context.Context, userID, appID uuid.UUID) (*ApplicationDetailDTO, error) {
	app, err := s.repo.FindByID(ctx, userID, appID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.NotFound("Application not found")
		}
		return nil, apperrors.Internal(err)
	}
	dto := toDetailDTO(app)
	return &dto, nil
}

func (s *service) Create(ctx context.Context, userID uuid.UUID, req CreateApplicationRequest) (*ApplicationDetailDTO, error) {
	fieldErrs := make(map[string]string)

	companyName := strings.TrimSpace(req.CompanyName)
	jobPosition := strings.TrimSpace(req.JobPosition)
	if companyName == "" {
		fieldErrs["company_name"] = "Company name is required"
	}
	if jobPosition == "" {
		fieldErrs["job_position"] = "Job position is required"
	}

	status := strings.TrimSpace(req.Status)
	if !models.IsValidStatus(status) {
		fieldErrs["status"] = "Invalid application status"
	}

	workLoc := trimOptionalPtr(req.WorkLocation)
	if workLoc != nil && !models.IsValidWorkLocation(*workLoc) {
		fieldErrs["work_location"] = "Work location must be WFO, WFH, Hybrid, or Remote"
	}

	empType := trimOptionalPtr(req.EmploymentType)
	if empType != nil && !models.IsValidEmploymentType(*empType) {
		fieldErrs["employment_type"] = "Invalid employment type"
	}

	jobURL := trimOptionalPtr(req.JobURL)
	if jobURL != nil && len(*jobURL) > 1000 {
		fieldErrs["job_url"] = "Job URL or application source must be at most 1000 characters"
	}

	salary := trimOptionalPtr(req.Salary)
	if salary != nil && len(*salary) > 100 {
		fieldErrs["salary"] = "Salary must be at most 100 characters"
	}

	location := trimOptionalPtr(req.Location)
	if location != nil && len(*location) > 255 {
		fieldErrs["location"] = "Location must be at most 255 characters"
	}

	var appliedAt *time.Time
	appliedStr := trimOptionalPtr(req.AppliedAt)
	if appliedStr != nil {
		parsed, err := time.Parse("2006-01-02", *appliedStr)
		if err != nil {
			fieldErrs["applied_at"] = "Applied date must use YYYY-MM-DD format"
		} else {
			appliedAt = &parsed
		}
	}
	if status != "" && status != models.StatusWishlist && appliedAt == nil {
		if _, exists := fieldErrs["applied_at"]; !exists {
			fieldErrs["applied_at"] = "Applied date is required when status is not Wishlist"
		}
	}

	var cvID *uuid.UUID
	var cvSnapshot *string
	if cvStr := trimOptionalPtr(req.CVID); cvStr != nil {
		parsedCV, err := uuid.Parse(*cvStr)
		if err != nil {
			fieldErrs["cv_id"] = "Invalid CV ID"
		} else {
			cv, err := s.repo.FindCVByIDAndUser(ctx, userID, parsedCV)
			if err != nil {
				if errors.Is(err, ErrCVNotFound) {
					fieldErrs["cv_id"] = "Selected CV was not found"
				} else {
					return nil, apperrors.Internal(err)
				}
			} else {
				cvID = &cv.ID
				labelCopy := cv.Label
				cvSnapshot = &labelCopy
			}
		}
	}

	if len(fieldErrs) > 0 {
		return nil, apperrors.Validation("Validation failed", fieldErrs)
	}

	now := time.Now().UTC()
	app := &models.Application{
		ID:             uuid.New(),
		UserID:         userID,
		CVID:           cvID,
		CVNameSnapshot: cvSnapshot,
		CompanyName:    companyName,
		JobPosition:    jobPosition,
		Location:       location,
		AppliedAt:      appliedAt,
		Salary:         salary,
		JobDescription: trimOptionalPtr(req.JobDescription),
		Qualifications: trimOptionalPtr(req.Qualifications),
		JobURL:         jobURL,
		WorkLocation:   workLoc,
		EmploymentType: empType,
		Status:         status,
		PersonalNotes:  trimOptionalPtr(req.PersonalNotes),
		CreatedAt:      now,
		UpdatedAt:      now,
	}

	history := &models.ApplicationStatusHistory{
		ID:             uuid.New(),
		PreviousStatus: nil,
		NewStatus:      status,
		ChangedAt:      now,
	}

	if err := s.repo.CreateWithHistory(ctx, app, history); err != nil {
		return nil, apperrors.Internal(err)
	}

	dto := toDetailDTO(app)
	return &dto, nil
}

func (s *service) Update(ctx context.Context, userID, appID uuid.UUID, req UpdateApplicationRequest) (*ApplicationDetailDTO, error) {
	app, err := s.repo.FindByID(ctx, userID, appID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.NotFound("Application not found")
		}
		return nil, apperrors.Internal(err)
	}

	fieldErrs := make(map[string]string)
	prevStatus := app.Status

	if req.CompanyName.Set {
		val := strings.TrimSpace(req.CompanyName.Value)
		if !req.CompanyName.Valid || val == "" {
			fieldErrs["company_name"] = "Company name is required"
		} else if len(val) > 255 {
			fieldErrs["company_name"] = "Company name must be at most 255 characters"
		} else {
			app.CompanyName = val
		}
	}

	if req.JobPosition.Set {
		val := strings.TrimSpace(req.JobPosition.Value)
		if !req.JobPosition.Valid || val == "" {
			fieldErrs["job_position"] = "Job position is required"
		} else if len(val) > 255 {
			fieldErrs["job_position"] = "Job position must be at most 255 characters"
		} else {
			app.JobPosition = val
		}
	}

	if req.Location.Set {
		app.Location = optionalToNullablePtr(req.Location)
		if app.Location != nil && len(*app.Location) > 255 {
			fieldErrs["location"] = "Location must be at most 255 characters"
		}
	}

	if req.Salary.Set {
		app.Salary = optionalToNullablePtr(req.Salary)
		if app.Salary != nil && len(*app.Salary) > 100 {
			fieldErrs["salary"] = "Salary must be at most 100 characters"
		}
	}

	if req.JobDescription.Set {
		app.JobDescription = optionalToNullablePtr(req.JobDescription)
	}

	if req.Qualifications.Set {
		app.Qualifications = optionalToNullablePtr(req.Qualifications)
	}

	if req.PersonalNotes.Set {
		app.PersonalNotes = optionalToNullablePtr(req.PersonalNotes)
	}

	if req.JobURL.Set {
		app.JobURL = optionalToNullablePtr(req.JobURL)
		if app.JobURL != nil && len(*app.JobURL) > 1000 {
			fieldErrs["job_url"] = "Job URL or application source must be at most 1000 characters"
		}
	}

	if req.WorkLocation.Set {
		app.WorkLocation = optionalToNullablePtr(req.WorkLocation)
		if app.WorkLocation != nil && !models.IsValidWorkLocation(*app.WorkLocation) {
			fieldErrs["work_location"] = "Work location must be WFO, WFH, Hybrid, or Remote"
		}
	}

	if req.EmploymentType.Set {
		app.EmploymentType = optionalToNullablePtr(req.EmploymentType)
		if app.EmploymentType != nil && !models.IsValidEmploymentType(*app.EmploymentType) {
			fieldErrs["employment_type"] = "Invalid employment type"
		}
	}

	if req.AppliedAt.Set {
		ptr := optionalToNullablePtr(req.AppliedAt)
		if ptr == nil {
			app.AppliedAt = nil
		} else {
			parsed, parseErr := time.Parse("2006-01-02", *ptr)
			if parseErr != nil {
				fieldErrs["applied_at"] = "Applied date must use YYYY-MM-DD format"
			} else {
				app.AppliedAt = &parsed
			}
		}
	}

	if req.Status.Set {
		val := strings.TrimSpace(req.Status.Value)
		if !req.Status.Valid || !models.IsValidStatus(val) {
			fieldErrs["status"] = "Invalid application status"
		} else {
			app.Status = val
		}
	}

	if app.Status != models.StatusWishlist && app.AppliedAt == nil {
		if _, exists := fieldErrs["applied_at"]; !exists {
			fieldErrs["applied_at"] = "Applied date is required when status is not Wishlist"
		}
	}

	if req.CVID.Set {
		ptr := optionalToNullablePtr(req.CVID)
		if ptr == nil {
			app.CVID = nil
			app.CVNameSnapshot = nil
		} else {
			parsedCV, parseErr := uuid.Parse(*ptr)
			if parseErr != nil {
				fieldErrs["cv_id"] = "Invalid CV ID"
			} else {
				cv, findErr := s.repo.FindCVByIDAndUser(ctx, userID, parsedCV)
				if findErr != nil {
					if errors.Is(findErr, ErrCVNotFound) {
						fieldErrs["cv_id"] = "Selected CV was not found"
					} else {
						return nil, apperrors.Internal(findErr)
					}
				} else {
					app.CVID = &cv.ID
					labelCopy := cv.Label
					app.CVNameSnapshot = &labelCopy
				}
			}
		}
	}

	if len(fieldErrs) > 0 {
		return nil, apperrors.Validation("Validation failed", fieldErrs)
	}

	now := time.Now().UTC()
	app.UpdatedAt = now

	var history *models.ApplicationStatusHistory
	if app.Status != prevStatus {
		prevCopy := prevStatus
		history = &models.ApplicationStatusHistory{
			ID:             uuid.New(),
			ApplicationID:  app.ID,
			PreviousStatus: &prevCopy,
			NewStatus:      app.Status,
			ChangedAt:      now,
		}
	}

	if err := s.repo.UpdateWithOptionalHistory(ctx, app, history); err != nil {
		return nil, apperrors.Internal(err)
	}

	dto := toDetailDTO(app)
	return &dto, nil
}

func (s *service) SoftDelete(ctx context.Context, userID, appID uuid.UUID) error {
	if err := s.repo.SoftDelete(ctx, userID, appID, time.Now().UTC()); err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("Application not found")
		}
		return apperrors.Internal(err)
	}
	return nil
}

func (s *service) ListHistory(ctx context.Context, userID, appID uuid.UUID) ([]StatusHistoryDTO, error) {
	if _, err := s.repo.FindByID(ctx, userID, appID); err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, apperrors.NotFound("Application not found")
		}
		return nil, apperrors.Internal(err)
	}

	items, err := s.repo.ListHistory(ctx, appID)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	dtos := make([]StatusHistoryDTO, 0, len(items))
	for _, h := range items {
		dtos = append(dtos, StatusHistoryDTO{
			ID:             h.ID,
			PreviousStatus: h.PreviousStatus,
			NewStatus:      h.NewStatus,
			ChangedAt:      h.ChangedAt,
		})
	}
	return dtos, nil
}

func (s *service) ListTrash(ctx context.Context, userID uuid.UUID, q TrashListQuery) ([]TrashItemDTO, response.Meta, error) {
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Limit < 1 {
		q.Limit = 10
	}
	if q.Limit > 100 {
		q.Limit = 100
	}

	items, total, err := s.repo.ListTrash(ctx, userID, q)
	if err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	retention := time.Duration(s.retentionDays) * 24 * time.Hour
	dtos := make([]TrashItemDTO, 0, len(items))
	for _, item := range items {
		if item.DeletedAt == nil {
			continue
		}
		dtos = append(dtos, TrashItemDTO{
			ID:                item.ID,
			CompanyName:       item.CompanyName,
			JobPosition:       item.JobPosition,
			Status:            item.Status,
			DeletedAt:         *item.DeletedAt,
			PermanentDeleteAt: item.DeletedAt.Add(retention),
		})
	}

	totalPages := int(math.Ceil(float64(total) / float64(q.Limit)))
	if totalPages == 0 {
		totalPages = 1
	}

	return dtos, response.Meta{
		Page:       q.Page,
		Limit:      q.Limit,
		Total:      total,
		TotalPages: totalPages,
	}, nil
}

func (s *service) Restore(ctx context.Context, userID, appID uuid.UUID) error {
	app, err := s.repo.FindTrashedByID(ctx, userID, appID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("Application not found in trash")
		}
		return apperrors.Internal(err)
	}

	now := time.Now().UTC()
	retention := time.Duration(s.retentionDays) * 24 * time.Hour
	if app.DeletedAt != nil && now.After(app.DeletedAt.Add(retention)) {
		return apperrors.BadRequest("Retention period has expired and this application can no longer be restored")
	}

	if err := s.repo.Restore(ctx, userID, appID, now); err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("Application not found in trash")
		}
		return apperrors.Internal(err)
	}
	return nil
}

func (s *service) PermanentDelete(ctx context.Context, userID, appID uuid.UUID) error {
	if err := s.repo.PermanentDelete(ctx, userID, appID); err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("Application not found in trash")
		}
		return apperrors.Internal(err)
	}
	return nil
}

func (s *service) PurgeExpiredTrash(ctx context.Context, retentionDays int) (int64, error) {
	if retentionDays <= 0 {
		retentionDays = s.retentionDays
	}
	cutoff := time.Now().UTC().Add(-time.Duration(retentionDays) * 24 * time.Hour)
	return s.repo.PurgeExpiredTrash(ctx, cutoff)
}

func trimOptionalPtr(p *string) *string {
	if p == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*p)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func optionalToNullablePtr(o OptionalString) *string {
	if !o.Valid {
		return nil
	}
	trimmed := strings.TrimSpace(o.Value)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func formatDatePtr(t *time.Time) *string {
	if t == nil {
		return nil
	}
	formatted := t.Format("2006-01-02")
	return &formatted
}

func toListItemDTO(a *models.Application) ApplicationListItemDTO {
	return ApplicationListItemDTO{
		ID:             a.ID,
		CompanyName:    a.CompanyName,
		JobPosition:    a.JobPosition,
		Location:       a.Location,
		AppliedAt:      formatDatePtr(a.AppliedAt),
		Salary:         a.Salary,
		WorkLocation:   a.WorkLocation,
		EmploymentType: a.EmploymentType,
		Status:         a.Status,
		CVID:           a.CVID,
		CVNameSnapshot: a.CVNameSnapshot,
		CreatedAt:      a.CreatedAt,
		UpdatedAt:      a.UpdatedAt,
	}
}

func toDetailDTO(a *models.Application) ApplicationDetailDTO {
	return ApplicationDetailDTO{
		ID:             a.ID,
		CompanyName:    a.CompanyName,
		JobPosition:    a.JobPosition,
		Location:       a.Location,
		AppliedAt:      formatDatePtr(a.AppliedAt),
		Salary:         a.Salary,
		JobDescription: a.JobDescription,
		Qualifications: a.Qualifications,
		JobURL:         a.JobURL,
		WorkLocation:   a.WorkLocation,
		EmploymentType: a.EmploymentType,
		Status:         a.Status,
		PersonalNotes:  a.PersonalNotes,
		CVID:           a.CVID,
		CVNameSnapshot: a.CVNameSnapshot,
		CreatedAt:      a.CreatedAt,
		UpdatedAt:      a.UpdatedAt,
	}
}
