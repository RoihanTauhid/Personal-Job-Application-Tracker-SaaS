package applications

import (
	"bytes"
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// OptionalString distinguishes omitted JSON fields from explicit null or string values in PATCH requests.
type OptionalString struct {
	Set   bool
	Valid bool
	Value string
}

func (o *OptionalString) UnmarshalJSON(data []byte) error {
	o.Set = true
	if bytes.Equal(bytes.TrimSpace(data), []byte("null")) {
		o.Valid = false
		o.Value = ""
		return nil
	}
	var s string
	if err := json.Unmarshal(data, &s); err != nil {
		return err
	}
	o.Valid = true
	o.Value = s
	return nil
}

type CreateApplicationRequest struct {
	CompanyName    string  `json:"company_name" binding:"required,min=1,max=255"`
	JobPosition    string  `json:"job_position" binding:"required,min=1,max=255"`
	Location       *string `json:"location"`
	AppliedAt      *string `json:"applied_at"`
	Salary         *string `json:"salary"`
	JobDescription *string `json:"job_description"`
	Qualifications *string `json:"qualifications"`
	JobURL         *string `json:"job_url"`
	WorkLocation   *string `json:"work_location"`
	EmploymentType *string `json:"employment_type"`
	Status         string  `json:"status" binding:"required"`
	PersonalNotes  *string `json:"personal_notes"`
	CVID           *string `json:"cv_id"`
}

type UpdateApplicationRequest struct {
	CompanyName    OptionalString `json:"company_name"`
	JobPosition    OptionalString `json:"job_position"`
	Location       OptionalString `json:"location"`
	AppliedAt      OptionalString `json:"applied_at"`
	Salary         OptionalString `json:"salary"`
	JobDescription OptionalString `json:"job_description"`
	Qualifications OptionalString `json:"qualifications"`
	JobURL         OptionalString `json:"job_url"`
	WorkLocation   OptionalString `json:"work_location"`
	EmploymentType OptionalString `json:"employment_type"`
	Status         OptionalString `json:"status"`
	PersonalNotes  OptionalString `json:"personal_notes"`
	CVID           OptionalString `json:"cv_id"`
}

type ListApplicationsQuery struct {
	Page           int
	Limit          int
	Search         string
	Status         string
	WorkLocation   string
	EmploymentType string
}

type ApplicationListItemDTO struct {
	ID             uuid.UUID  `json:"id"`
	CompanyName    string     `json:"company_name"`
	JobPosition    string     `json:"job_position"`
	Location       *string    `json:"location"`
	AppliedAt      *string    `json:"applied_at"`
	Salary         *string    `json:"salary"`
	WorkLocation   *string    `json:"work_location"`
	EmploymentType *string    `json:"employment_type"`
	Status         string     `json:"status"`
	CVID           *uuid.UUID `json:"cv_id"`
	CVNameSnapshot *string    `json:"cv_name_snapshot"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

type ApplicationDetailDTO struct {
	ID             uuid.UUID  `json:"id"`
	CompanyName    string     `json:"company_name"`
	JobPosition    string     `json:"job_position"`
	Location       *string    `json:"location"`
	AppliedAt      *string    `json:"applied_at"`
	Salary         *string    `json:"salary"`
	JobDescription *string    `json:"job_description"`
	Qualifications *string    `json:"qualifications"`
	JobURL         *string    `json:"job_url"`
	WorkLocation   *string    `json:"work_location"`
	EmploymentType *string    `json:"employment_type"`
	Status         string     `json:"status"`
	PersonalNotes  *string    `json:"personal_notes"`
	CVID           *uuid.UUID `json:"cv_id"`
	CVNameSnapshot *string    `json:"cv_name_snapshot"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

type StatusHistoryDTO struct {
	ID             uuid.UUID `json:"id"`
	PreviousStatus *string   `json:"previous_status"`
	NewStatus      string    `json:"new_status"`
	ChangedAt      time.Time `json:"changed_at"`
}

type TrashListQuery struct {
	Page   int
	Limit  int
	Search string
}

type TrashItemDTO struct {
	ID                uuid.UUID `json:"id"`
	CompanyName       string    `json:"company_name"`
	JobPosition       string    `json:"job_position"`
	Status            string    `json:"status"`
	DeletedAt         time.Time `json:"deleted_at"`
	PermanentDeleteAt time.Time `json:"permanent_delete_at"`
}

