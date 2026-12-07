package storage

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

// LocalStorage stores CV files inside a private local root directory isolated per user ID.
type LocalStorage struct {
	rootDir string
}

// NewLocalStorage initializes LocalStorage and ensures the root directory exists.
func NewLocalStorage(rootDir string) (*LocalStorage, error) {
	absRoot, err := filepath.Abs(rootDir)
	if err != nil {
		return nil, fmt.Errorf("resolve storage root: %w", err)
	}
	if err := os.MkdirAll(absRoot, 0o750); err != nil {
		return nil, fmt.Errorf("create storage root: %w", err)
	}
	return &LocalStorage{rootDir: absRoot}, nil
}

// Save writes file bytes into <root>/<userID>/<storedFilename> and returns the safe relative path.
func (s *LocalStorage) Save(userID string, storedFilename string, content io.Reader) (string, error) {
	safeUser := filepath.Base(userID)
	safeFile := filepath.Base(storedFilename)
	relPath := filepath.Join(safeUser, safeFile)

	absPath, err := s.resolveSafePath(relPath)
	if err != nil {
		return "", err
	}

	if err := os.MkdirAll(filepath.Dir(absPath), 0o750); err != nil {
		return "", fmt.Errorf("create user cv directory: %w", err)
	}

	dst, err := os.OpenFile(absPath, os.O_CREATE|os.O_WRONLY|os.O_EXCL, 0o640)
	if err != nil {
		return "", fmt.Errorf("create cv file: %w", err)
	}

	if _, err := io.Copy(dst, content); err != nil {
		_ = dst.Close()
		_ = os.Remove(absPath)
		return "", fmt.Errorf("write cv file: %w", err)
	}

	if err := dst.Close(); err != nil {
		_ = os.Remove(absPath)
		return "", fmt.Errorf("close cv file: %w", err)
	}

	return filepath.ToSlash(relPath), nil
}

// Open opens a stored CV file after verifying it stays inside rootDir.
func (s *LocalStorage) Open(relativePath string) (io.ReadCloser, error) {
	absPath, err := s.resolveSafePath(relativePath)
	if err != nil {
		return nil, err
	}
	f, err := os.Open(absPath)
	if err != nil {
		return nil, err
	}
	return f, nil
}

// Delete removes a single CV file from private storage.
func (s *LocalStorage) Delete(relativePath string) error {
	absPath, err := s.resolveSafePath(relativePath)
	if err != nil {
		return err
	}
	if err := os.Remove(absPath); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

// DeleteUserDir removes a user's entire private CV directory during account deletion.
func (s *LocalStorage) DeleteUserDir(userID string) error {
	safeUser := filepath.Base(userID)
	absPath, err := s.resolveSafePath(safeUser)
	if err != nil {
		return err
	}
	if err := os.RemoveAll(absPath); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

func (s *LocalStorage) resolveSafePath(relativePath string) (string, error) {
	cleaned := filepath.Clean(filepath.FromSlash(relativePath))
	if cleaned == "." || cleaned == ".." || filepath.IsAbs(cleaned) || strings.HasPrefix(cleaned, ".."+string(os.PathSeparator)) {
		return "", fmt.Errorf("invalid storage path")
	}
	absPath := filepath.Join(s.rootDir, cleaned)
	if !strings.HasPrefix(absPath, s.rootDir+string(os.PathSeparator)) {
		return "", fmt.Errorf("storage path escapes root directory")
	}
	return absPath, nil
}
