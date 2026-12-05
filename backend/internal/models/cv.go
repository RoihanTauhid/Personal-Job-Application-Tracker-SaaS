package models

import (
	"time"

	"github.com/google/uuid"
)

// CV represents an uploaded CV file metadata record stored in private VPS storage.
type CV struct {
	ID               uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID           uuid.UUID `gorm:"type:uuid;not null;index"`
	Label            string    `gorm:"type:varchar(100);not null"`
	OriginalFilename string    `gorm:"type:varchar(255);not null"`
	StoragePath      string    `gorm:"type:text;not null"`
	MimeType         string    `gorm:"type:varchar(100);not null"`
	FileSize         int64     `gorm:"not null"`
	CreatedAt        time.Time `gorm:"not null;default:now()"`
	UpdatedAt        time.Time `gorm:"not null;default:now()"`
}

func (CV) TableName() string {
	return "cvs"
}
