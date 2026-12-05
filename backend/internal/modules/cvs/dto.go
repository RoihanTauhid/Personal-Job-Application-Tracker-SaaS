package cvs

import (
	"time"

	"github.com/google/uuid"
)

const MaxCVFileSize int64 = 5 * 1024 * 1024 // 5 MB (5,242,880 bytes)

type CVDTO struct {
	ID               uuid.UUID `json:"id"`
	Label            string    `json:"label"`
	OriginalFilename string    `json:"original_filename"`
	MimeType         string    `json:"mime_type"`
	FileSize         int64     `json:"file_size"`
	CreatedAt        time.Time `json:"created_at"`
}

type DownloadPayload struct {
	OriginalFilename string
	MimeType         string
	StoragePath      string
}
