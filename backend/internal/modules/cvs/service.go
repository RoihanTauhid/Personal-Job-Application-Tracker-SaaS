package cvs

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"io"
	"log/slog"
	"mime/multipart"
	"path/filepath"
	"strings"
	"time"
	"unicode"

	"github.com/google/uuid"

	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/platform/storage"
	apperrors "personal-job-tracker/internal/shared/errors"
)

type Service interface {
	Upload(ctx context.Context, userID uuid.UUID, label string, fileHeader *multipart.FileHeader) (*CVDTO, error)
	List(ctx context.Context, userID uuid.UUID) ([]CVDTO, error)
	GetDownload(ctx context.Context, userID, cvID uuid.UUID) (*DownloadPayload, io.ReadCloser, error)
	Delete(ctx context.Context, userID, cvID uuid.UUID) error
}

type service struct {
	repo    Repository
	storage storage.Storage
	log     *slog.Logger
}

func NewService(repo Repository, store storage.Storage, log *slog.Logger) Service {
	return &service{repo: repo, storage: store, log: log}
}

func (s *service) Upload(ctx context.Context, userID uuid.UUID, label string, fileHeader *multipart.FileHeader) (*CVDTO, error) {
	trimmedLabel := strings.TrimSpace(label)
	if trimmedLabel == "" || len(trimmedLabel) > 100 {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"label": "CV label is required and must be at most 100 characters",
		})
	}

	if fileHeader == nil {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"file": "CV file is required",
		})
	}

	if fileHeader.Size <= 0 {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"file": "CV file cannot be empty",
		})
	}

	if fileHeader.Size > MaxCVFileSize {
		return nil, apperrors.PayloadTooLarge("CV file size exceeds the 5 MB limit")
	}

	ext := strings.ToLower(filepath.Ext(fileHeader.Filename))
	if ext != ".pdf" && ext != ".doc" && ext != ".docx" {
		return nil, apperrors.UnsupportedMediaType("Only PDF, DOC, and DOCX files are supported")
	}

	src, err := fileHeader.Open()
	if err != nil {
		return nil, apperrors.BadRequest("Unable to read uploaded file")
	}
	defer func() { _ = src.Close() }()

	// Read at most MaxCVFileSize + 1 bytes so spoofed Content-Length headers cannot bypass the 5 MB limit.
	limited := io.LimitReader(src, MaxCVFileSize+1)
	data, err := io.ReadAll(limited)
	if err != nil {
		return nil, apperrors.Internal(err)
	}
	if int64(len(data)) == 0 {
		return nil, apperrors.Validation("Validation failed", map[string]string{
			"file": "CV file cannot be empty",
		})
	}
	if int64(len(data)) > MaxCVFileSize {
		return nil, apperrors.PayloadTooLarge("CV file size exceeds the 5 MB limit")
	}

	mimeType, valid := validateCVSignature(ext, data)
	if !valid {
		return nil, apperrors.UnsupportedMediaType("File contents do not match an allowed CV format (PDF, DOC, DOCX)")
	}

	storedName := uuid.NewString() + ext
	storagePath, err := s.storage.Save(userID.String(), storedName, bytes.NewReader(data))
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	origName := sanitizeFilename(fileHeader.Filename)
	if origName == "" {
		origName = "cv" + ext
	}

	now := time.Now().UTC()
	cv := &models.CV{
		ID:               uuid.New(),
		UserID:           userID,
		Label:            trimmedLabel,
		OriginalFilename: origName,
		StoragePath:      storagePath,
		MimeType:         mimeType,
		FileSize:         int64(len(data)),
		CreatedAt:        now,
		UpdatedAt:        now,
	}

	if err := s.repo.Create(ctx, cv); err != nil {
		_ = s.storage.Delete(storagePath)
		return nil, apperrors.Internal(err)
	}

	dto := toCVDTO(cv)
	return &dto, nil
}

func (s *service) List(ctx context.Context, userID uuid.UUID) ([]CVDTO, error) {
	items, err := s.repo.ListByUser(ctx, userID)
	if err != nil {
		return nil, apperrors.Internal(err)
	}

	dtos := make([]CVDTO, 0, len(items))
	for i := range items {
		dtos = append(dtos, toCVDTO(&items[i]))
	}
	return dtos, nil
}

func (s *service) GetDownload(ctx context.Context, userID, cvID uuid.UUID) (*DownloadPayload, io.ReadCloser, error) {
	cv, err := s.repo.FindByIDAndUser(ctx, userID, cvID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil, nil, apperrors.NotFound("CV not found")
		}
		return nil, nil, apperrors.Internal(err)
	}

	reader, err := s.storage.Open(cv.StoragePath)
	if err != nil {
		return nil, nil, apperrors.NotFound("CV file is no longer available")
	}

	payload := &DownloadPayload{
		OriginalFilename: sanitizeFilename(cv.OriginalFilename),
		MimeType:         cv.MimeType,
		StoragePath:      cv.StoragePath,
	}
	return payload, reader, nil
}

func (s *service) Delete(ctx context.Context, userID, cvID uuid.UUID) error {
	deletedCV, err := s.repo.DeleteWithSnapshot(ctx, userID, cvID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return apperrors.NotFound("CV not found")
		}
		return apperrors.Internal(err)
	}

	if err := s.storage.Delete(deletedCV.StoragePath); err != nil {
		s.log.Warn("initial cv file delete failed, scheduling retry", "cv_id", cvID, "error", err)
		go s.retryDeleteFile(deletedCV.StoragePath)
	}

	return nil
}

func (s *service) retryDeleteFile(storagePath string) {
	backoffs := []time.Duration{2 * time.Second, 10 * time.Second, 30 * time.Second}
	for _, wait := range backoffs {
		time.Sleep(wait)
		if err := s.storage.Delete(storagePath); err == nil {
			return
		}
	}
	s.log.Error("failed to delete orphaned cv file after retries", "storage_path", storagePath)
}

func validateCVSignature(ext string, data []byte) (string, bool) {
	switch ext {
	case ".pdf":
		if len(data) >= 5 && bytes.HasPrefix(data, []byte("%PDF-")) {
			return "application/pdf", true
		}
		return "", false

	case ".doc":
		oleHeader := []byte{0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1}
		if len(data) >= len(oleHeader) && bytes.HasPrefix(data, oleHeader) {
			return "application/msword", true
		}
		return "", false

	case ".docx":
		if len(data) < 4 || !bytes.HasPrefix(data, []byte{0x50, 0x4B, 0x03, 0x04}) {
			return "", false
		}
		zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			return "", false
		}
		hasContentTypes := false
		hasWordDir := false
		for _, f := range zr.File {
			if f.Name == "[Content_Types].xml" {
				hasContentTypes = true
			}
			if strings.HasPrefix(f.Name, "word/") {
				hasWordDir = true
			}
		}
		if hasContentTypes && hasWordDir {
			return "application/vnd.openxmlformats-officedocument.wordprocessingml.document", true
		}
		return "", false

	default:
		return "", false
	}
}

func sanitizeFilename(name string) string {
	base := filepath.Base(strings.TrimSpace(name))
	var b strings.Builder
	for _, r := range base {
		if unicode.IsControl(r) || r == '"' || r == '\\' || r == '/' {
			continue
		}
		b.WriteRune(r)
	}
	cleaned := strings.TrimSpace(b.String())
	if cleaned == "." || cleaned == ".." {
		return ""
	}
	return cleaned
}

func toCVDTO(cv *models.CV) CVDTO {
	return CVDTO{
		ID:               cv.ID,
		Label:            cv.Label,
		OriginalFilename: cv.OriginalFilename,
		MimeType:         cv.MimeType,
		FileSize:         cv.FileSize,
		CreatedAt:        cv.CreatedAt,
	}
}
