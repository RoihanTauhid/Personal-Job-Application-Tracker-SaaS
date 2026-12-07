package models

import (
	"time"

	"github.com/google/uuid"
)

const (
	RoleUser  = "user"
	RoleAdmin = "admin"

	AccountStatusActive    = "active"
	AccountStatusSuspended = "suspended"
)

// User represents a registered account in the users table.
type User struct {
	ID              uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	FullName        string    `gorm:"type:varchar(100);not null"`
	Email           string    `gorm:"type:varchar(255);uniqueIndex;not null"`
	PasswordHash    string    `gorm:"type:varchar(255);not null"`
	Role            string     `gorm:"type:varchar(20);not null;default:'user'"`
	AccountStatus   string     `gorm:"type:varchar(20);not null;default:'active'"`
	SuspendedReason *string    `gorm:"type:text"`
	EmailVerified   bool       `gorm:"not null;default:false"`
	EmailVerifiedAt *time.Time `gorm:"type:timestamptz"`
	CreatedAt       time.Time  `gorm:"not null;default:now()"`
	UpdatedAt       time.Time  `gorm:"not null;default:now()"`
}

func (User) TableName() string {
	return "users"
}
