package main

import (
	"errors"
	"flag"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-job-tracker/internal/config"
	"personal-job-tracker/internal/database"
	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/shared/security"
	"personal-job-tracker/internal/shared/validator"
)

func main() {
	emailFlag := flag.String("email", "", "Email for admin user (required)")
	passwordFlag := flag.String("password", "", "Password for admin user (required if creating new user, min 8 chars)")
	nameFlag := flag.String("name", "Jejak Karir Admin", "Full name for admin user")
	flag.Parse()

	email := validator.NormalizeEmail(*emailFlag)
	if email == "" || !strings.Contains(email, "@") {
		log.Fatal("valid -email is required")
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	db, err := database.NewPostgres(cfg)
	if err != nil {
		log.Fatalf("connect database: %v", err)
	}

	var existing models.User
	err = db.Where("email = ?", email).First(&existing).Error
	if err == nil {
		now := time.Now().UTC()
		updates := map[string]any{
			"role":              models.RoleAdmin,
			"account_status":    models.AccountStatusActive,
			"suspended_reason":  nil,
			"email_verified":    true,
			"email_verified_at": now,
			"updated_at":        now,
		}
		if strings.TrimSpace(*passwordFlag) != "" {
			if len(*passwordFlag) < 8 {
				log.Fatal("password must be at least 8 characters")
			}
			hash, hErr := security.HashPassword(*passwordFlag)
			if hErr != nil {
				log.Fatalf("hash password: %v", hErr)
			}
			updates["password_hash"] = hash
		}
		if err := db.Model(&models.User{}).Where("id = ?", existing.ID).Updates(updates).Error; err != nil {
			log.Fatalf("promote admin failed: %v", err)
		}
		fmt.Printf("Admin role granted to existing user: %s (%s)\n", existing.Email, existing.ID.String())
		return
	}

	if !errors.Is(err, gorm.ErrRecordNotFound) {
		log.Fatalf("query user failed: %v", err)
	}

	if len(*passwordFlag) < 8 {
		log.Fatal("-password (min 8 chars) is required when creating a new admin account")
	}

	hash, err := security.HashPassword(*passwordFlag)
	if err != nil {
		log.Fatalf("hash password: %v", err)
	}

	fullName := strings.TrimSpace(*nameFlag)
	if len(fullName) < 2 {
		fullName = "Jejak Karir Admin"
	}

	now := time.Now().UTC()
	adminUser := models.User{
		ID:              uuid.New(),
		FullName:        fullName,
		Email:           email,
		PasswordHash:    hash,
		Role:            models.RoleAdmin,
		AccountStatus:   models.AccountStatusActive,
		EmailVerified:   true,
		EmailVerifiedAt: &now,
	}

	err = db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&adminUser).Error; err != nil {
			return err
		}

		var freePlan models.Plan
		if err := tx.Where("code = ?", "free").First(&freePlan).Error; err == nil {
			sub := models.Subscription{
				ID:        uuid.New(),
				UserID:    adminUser.ID,
				PlanID:    freePlan.ID,
				Status:    models.SubscriptionActive,
				StartedAt: time.Now().UTC(),
				AutoRenew: false,
			}
			if err := tx.Create(&sub).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		log.Fatalf("create admin failed: %v", err)
	}

	fmt.Printf("Created admin account: %s (%s)\n", adminUser.Email, adminUser.ID.String())
}
