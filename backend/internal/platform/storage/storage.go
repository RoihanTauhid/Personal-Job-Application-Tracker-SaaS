package storage

import "io"

// Storage abstracts private CV file operations so local VPS storage can later swap to S3-compatible storage.
type Storage interface {
	Save(userID string, storedFilename string, content io.Reader) (string, error)
	Open(relativePath string) (io.ReadCloser, error)
	Delete(relativePath string) error
	DeleteUserDir(userID string) error
}
