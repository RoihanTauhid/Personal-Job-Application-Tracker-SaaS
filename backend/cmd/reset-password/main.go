package main

import (
	"errors"
	"flag"
	"fmt"
	"log"
	"strings"
	"time"

	"gorm.io/gorm"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/database"
	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/shared/security"
	"personal-job-tracker/internal/shared/validator"
)

func main() {
	emailFlag := flag.String("email", "", "Email of the user whose password will be reset (required)")
	passwordFlag := flag.String("password", "", "New password, 8-72 characters (required)")
	flag.Parse()

	email := validator.NormalizeEmail(*emailFlag)
	if email == "" || !strings.Contains(email, "@") {
		log.Fatal("valid -email is required")
	}

	newPassword := *passwordFlag
	if len(newPassword) < 8 || len(newPassword) > 72 {
		log.Fatal("-password must be between 8 and 72 characters")
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	db, err := database.NewPostgres(cfg)
	if err != nil {
		log.Fatalf("connect database: %v", err)
	}

	var user models.User
	if err := db.Where("email = ?", email).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			log.Fatalf("user with email %s not found", email)
		}
		log.Fatalf("query user failed: %v", err)
	}

	hash, err := security.HashPassword(newPassword)
	if err != nil {
		log.Fatalf("hash password: %v", err)
	}

	now := time.Now().UTC()
	err = db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&models.User{}).Where("id = ?", user.ID).Updates(map[string]any{
			"password_hash": hash,
			"updated_at":    now,
		}).Error; err != nil {
			return err
		}

		if err := tx.Model(&models.RefreshToken{}).
			Where("user_id = ? AND revoked_at IS NULL", user.ID).
			Update("revoked_at", now).Error; err != nil {
			return err
		}

		return nil
	})
	if err != nil {
		log.Fatalf("reset password failed: %v", err)
	}

	fmt.Printf("Password reset successfully for %s (role: %s)\n", user.Email, user.Role)
}
