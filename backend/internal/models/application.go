package models

import (
	"time"

	"github.com/google/uuid"
)

const (
	StatusWishlist   = "Wishlist"
	StatusApplied    = "Applied"
	StatusScreening  = "Screening"
	StatusAssessment = "Assessment"
	StatusInterview  = "Interview"
	StatusOffering   = "Offering"
	StatusAccepted   = "Accepted"
	StatusRejected   = "Rejected"
	StatusWithdrawn  = "Withdrawn"
)

// ValidStatuses lists all 9 allowed application statuses from PRD 5.4.
var ValidStatuses = []string{
	StatusWishlist,
	StatusApplied,
	StatusScreening,
	StatusAssessment,
	StatusInterview,
	StatusOffering,
	StatusAccepted,
	StatusRejected,
	StatusWithdrawn,
}

// ActiveStatuses lists the 5 active pipeline statuses per PRD BR-05.
var ActiveStatuses = []string{
	StatusApplied,
	StatusScreening,
	StatusAssessment,
	StatusInterview,
	StatusOffering,
}

// ValidWorkLocations lists allowed Work Location values from PRD 5.2.
var ValidWorkLocations = []string{"WFO", "WFH", "Hybrid", "Remote"}

// ValidEmploymentTypes lists allowed Employment Type values from PRD 5.3.
var ValidEmploymentTypes = []string{"Full-time", "Part-time", "Internship", "Contract", "Freelance"}

// IsValidStatus checks whether s is one of the 9 valid application statuses.
func IsValidStatus(s string) bool {
	return contains(ValidStatuses, s)
}

// IsValidWorkLocation checks whether v is one of the 4 valid work locations.
func IsValidWorkLocation(v string) bool {
	return contains(ValidWorkLocations, v)
}

// IsValidEmploymentType checks whether v is one of the 5 valid employment types.
func IsValidEmploymentType(v string) bool {
	return contains(ValidEmploymentTypes, v)
}

func contains(items []string, target string) bool {
	for _, item := range items {
		if item == target {
			return true
		}
	}
	return false
}

// Application represents a user's tracked job application.
type Application struct {
	ID             uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID         uuid.UUID  `gorm:"type:uuid;not null;index"`
	CVID           *uuid.UUID `gorm:"type:uuid"`
	CVNameSnapshot *string    `gorm:"type:varchar(255)"`
	CompanyName    string     `gorm:"type:varchar(255);not null"`
	JobPosition    string     `gorm:"type:varchar(255);not null"`
	Location       *string    `gorm:"type:varchar(255)"`
	AppliedAt      *time.Time `gorm:"type:date"`
	Salary         *string    `gorm:"type:varchar(100)"`
	JobDescription *string    `gorm:"type:text"`
	Qualifications *string    `gorm:"type:text"`
	JobURL         *string    `gorm:"type:text"`
	WorkLocation   *string    `gorm:"type:varchar(20)"`
	EmploymentType *string    `gorm:"type:varchar(20)"`
	Status         string     `gorm:"type:varchar(20);not null"`
	PersonalNotes  *string    `gorm:"type:text"`
	DeletedAt      *time.Time `gorm:"type:timestamptz"`
	CreatedAt      time.Time  `gorm:"not null;default:now()"`
	UpdatedAt      time.Time  `gorm:"not null;default:now()"`
}

func (Application) TableName() string {
	return "applications"
}
