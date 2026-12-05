package dashboard

import (
	"time"

	"github.com/google/uuid"
)

type LatestApplicationDTO struct {
	ID             uuid.UUID `json:"id"`
	CompanyName    string    `json:"company_name"`
	JobPosition    string    `json:"job_position"`
	AppliedAt      *string   `json:"applied_at"`
	WorkLocation   *string   `json:"work_location"`
	EmploymentType *string   `json:"employment_type"`
	Status         string    `json:"status"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type DashboardDTO struct {
	TotalApplications  int64                  `json:"total_applications"`
	ActiveApplications int64                  `json:"active_applications"`
	Interviews         int64                  `json:"interviews"`
	Offering           int64                  `json:"offering"`
	Accepted           int64                  `json:"accepted"`
	Rejected           int64                  `json:"rejected"`
	LatestApplications []LatestApplicationDTO `json:"latest_applications"`
}
