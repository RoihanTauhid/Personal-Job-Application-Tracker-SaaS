package errors

import "net/http"

// AppError represents a structured domain or HTTP error safe to return to clients.
type AppError struct {
	StatusCode int
	Code       string
	Message    string
	Fields     map[string]string
	Err        error
}

func (e *AppError) Error() string {
	if e.Err != nil {
		return e.Message + ": " + e.Err.Error()
	}
	return e.Message
}

func (e *AppError) Unwrap() error {
	return e.Err
}

func BadRequest(message string) *AppError {
	return &AppError{StatusCode: http.StatusBadRequest, Message: message}
}

func Unauthorized(message string) *AppError {
	return &AppError{StatusCode: http.StatusUnauthorized, Message: message}
}

func Forbidden(message string) *AppError {
	return &AppError{StatusCode: http.StatusForbidden, Message: message}
}

func ForbiddenCode(code, message string) *AppError {
	return &AppError{StatusCode: http.StatusForbidden, Code: code, Message: message}
}

func NotFound(message string) *AppError {
	return &AppError{StatusCode: http.StatusNotFound, Message: message}
}

func Conflict(message string) *AppError {
	return &AppError{StatusCode: http.StatusConflict, Message: message}
}

func PayloadTooLarge(message string) *AppError {
	return &AppError{StatusCode: http.StatusRequestEntityTooLarge, Message: message}
}

func UnsupportedMediaType(message string) *AppError {
	return &AppError{StatusCode: http.StatusUnsupportedMediaType, Message: message}
}

func Validation(message string, fields map[string]string) *AppError {
	return &AppError{StatusCode: http.StatusUnprocessableEntity, Message: message, Fields: fields}
}

func TooManyRequests(message string) *AppError {
	return &AppError{StatusCode: http.StatusTooManyRequests, Message: message}
}

func Internal(err error) *AppError {
	return &AppError{StatusCode: http.StatusInternalServerError, Message: "Internal server error", Err: err}
}
