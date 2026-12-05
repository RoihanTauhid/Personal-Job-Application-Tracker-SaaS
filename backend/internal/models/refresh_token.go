package models

import (
	"time"

	"github.com/google/uuid"
)

// RefreshToken stores hashed refresh tokens for rotation and revocation tracking.
type RefreshToken struct {
	ID           uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID       uuid.UUID  `gorm:"type:uuid;not null;index"`
	TokenHash    string     `gorm:"type:varchar(255);uniqueIndex;not null"`
	ExpiresAt    time.Time  `gorm:"not null"`
	RevokedAt    *time.Time `gorm:"type:timestamptz"`
	ReplacedByID *uuid.UUID `gorm:"type:uuid"`
	CreatedAt    time.Time  `gorm:"not null;default:now()"`
}

func (RefreshToken) TableName() string {
	return "refresh_tokens"
}
