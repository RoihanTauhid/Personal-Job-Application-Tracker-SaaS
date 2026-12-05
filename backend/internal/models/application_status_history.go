package models

import (
	"time"

	"github.com/google/uuid"
)

// ApplicationStatusHistory records an immutable status transition event for an application.
type ApplicationStatusHistory struct {
	ID             uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	ApplicationID  uuid.UUID `gorm:"type:uuid;not null;index"`
	PreviousStatus *string   `gorm:"type:varchar(20)"`
	NewStatus      string    `gorm:"type:varchar(20);not null"`
	ChangedAt      time.Time `gorm:"not null;default:now()"`
}

func (ApplicationStatusHistory) TableName() string {
	return "application_status_histories"
}
