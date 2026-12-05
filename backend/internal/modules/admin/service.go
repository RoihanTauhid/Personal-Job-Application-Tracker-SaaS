package admin

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"

	"personal-job-tracker/internal/models"
	"personal-job-tracker/internal/platform/storage"
	apperrors "personal-job-tracker/internal/shared/errors"
	"personal-job-tracker/internal/shared/response"
)

type Service interface {
	GetDashboard(ctx context.Context) (*DashboardDTO, error)
	ListUsers(ctx context.Context, query PaginationQuery) ([]AdminUserRowDTO, response.Meta, error)
	GetUserDetail(ctx context.Context, userID uuid.UUID) (*AdminUserDetailDTO, error)
	UpdateUserStatus(ctx context.Context, adminID, targetUserID uuid.UUID, req UpdateUserStatusRequest, ip string) (*AdminUserDetailDTO, error)
	DeleteUser(ctx context.Context, adminID, targetUserID uuid.UUID, ip string) error
	ListPlans(ctx context.Context) ([]AdminPlanDTO, error)
	CreatePlan(ctx context.Context, adminID uuid.UUID, req CreatePlanRequest, ip string) (*AdminPlanDTO, error)
	UpdatePlan(ctx context.Context, adminID, planID uuid.UUID, req UpdatePlanRequest, ip string) (*AdminPlanDTO, error)
	UpdatePlanFeatures(ctx context.Context, adminID, planID uuid.UUID, req UpdatePlanFeaturesRequest, ip string) (*AdminPlanDTO, error)
	ListFeatures(ctx context.Context) ([]AdminFeatureDTO, error)
	UpdateFeature(ctx context.Context, adminID uuid.UUID, code string, req UpdateFeatureRequest, ip string) (*AdminFeatureDTO, error)
	ListSubscriptions(ctx context.Context, query PaginationQuery) ([]AdminSubscriptionRowDTO, response.Meta, error)
	UpdateSubscription(ctx context.Context, adminID, subID uuid.UUID, req UpdateSubscriptionRequest, ip string) (*AdminSubscriptionRowDTO, error)
	ListPayments(ctx context.Context, query PaginationQuery) ([]AdminPaymentRowDTO, response.Meta, error)
	GetAnalytics(ctx context.Context) (*AnalyticsDTO, error)
	ListSettings(ctx context.Context) ([]SystemSettingDTO, error)
	UpdateSettings(ctx context.Context, adminID uuid.UUID, req UpdateSettingsRequest, ip string) ([]SystemSettingDTO, error)
	ListActivityLogs(ctx context.Context, query PaginationQuery) ([]ActivityLogDTO, response.Meta, error)
}

type service struct {
	db      *gorm.DB
	storage storage.Storage
	log     *slog.Logger
}

func NewService(db *gorm.DB, store storage.Storage, log *slog.Logger) Service {
	return &service{db: db, storage: store, log: log}
}

func buildMeta(page, limit int, total int64) response.Meta {
	totalPages := 1
	if total > 0 {
		totalPages = int(math.Ceil(float64(total) / float64(limit)))
	}
	return response.Meta{
		Page:       page,
		Limit:      limit,
		Total:      total,
		TotalPages: totalPages,
	}
}

func toJSONPtr(v any) *string {
	if v == nil {
		return nil
	}
	b, err := json.Marshal(v)
	if err != nil {
		return nil
	}
	s := string(b)
	return &s
}

func recordAuditLog(tx *gorm.DB, adminID uuid.UUID, action, entityType string, entityID *string, oldVal, newVal any, ip string) error {
	var ipPtr *string
	if strings.TrimSpace(ip) != "" {
		trimmed := strings.TrimSpace(ip)
		ipPtr = &trimmed
	}
	entry := models.AdminActivityLog{
		ID:          uuid.New(),
		AdminUserID: adminID,
		Action:      action,
		EntityType:  entityType,
		EntityID:    entityID,
		OldValues:   toJSONPtr(oldVal),
		NewValues:   toJSONPtr(newVal),
		IPAddress:   ipPtr,
		CreatedAt:   time.Now().UTC(),
	}
	return tx.Create(&entry).Error
}

func (s *service) GetDashboard(ctx context.Context) (*DashboardDTO, error) {
	dto := &DashboardDTO{
		RecentUsers:    []AdminRecentUserDTO{},
		RecentPayments: []AdminRecentPaymentDTO{},
	}

	s.db.WithContext(ctx).Table("users").Where("role = 'user'").Count(&dto.TotalUsers)
	s.db.WithContext(ctx).Table("users").Where("role = 'user' AND account_status = ?", models.AccountStatusActive).Count(&dto.ActiveUsers)
	s.db.WithContext(ctx).Table("users").Where("role = 'user' AND account_status = ?", models.AccountStatusSuspended).Count(&dto.SuspendedUsers)
	s.db.WithContext(ctx).Table("users").Where("role = ?", models.RoleAdmin).Count(&dto.TotalAdmins)

	s.db.WithContext(ctx).Table("subscriptions").Where("status = ?", models.SubscriptionActive).Count(&dto.ActiveSubscriptions)
	s.db.WithContext(ctx).
		Table("subscriptions s").
		Joins("JOIN plans p ON p.id = s.plan_id").
		Joins("JOIN users u ON u.id = s.user_id").
		Where("u.role = 'user' AND s.status = ? AND p.code = 'free'", models.SubscriptionActive).
		Count(&dto.FreePlanUsers)
	s.db.WithContext(ctx).
		Table("subscriptions s").
		Joins("JOIN plans p ON p.id = s.plan_id").
		Joins("JOIN users u ON u.id = s.user_id").
		Where("u.role = 'user' AND s.status = ? AND p.code <> 'free'", models.SubscriptionActive).
		Count(&dto.ProPlanUsers)

	s.db.WithContext(ctx).Table("payments").
		Select("COALESCE(SUM(amount), 0)").
		Where("status = ?", models.PaymentPaid).
		Scan(&dto.TotalRevenue)

	startOfMonth := time.Now().UTC().AddDate(0, 0, -30)
	s.db.WithContext(ctx).Table("payments").
		Select("COALESCE(SUM(amount), 0)").
		Where("status = ? AND COALESCE(paid_at, created_at) >= ?", models.PaymentPaid, startOfMonth).
		Scan(&dto.MonthlyRevenue)

	// Aggregate counts only — admin never reads private CV or application contents.
	s.db.WithContext(ctx).Table("applications").Count(&dto.TotalApplications)
	s.db.WithContext(ctx).Table("cvs").Count(&dto.TotalCVs)

	s.db.WithContext(ctx).Table("feature_definitions").Where("availability_status = ?", models.FeatureActive).Count(&dto.ActiveFeatures)
	s.db.WithContext(ctx).Table("feature_definitions").Where("availability_status = ?", models.FeatureUnderDevelopment).Count(&dto.UnderDevelopmentFeatures)
	s.db.WithContext(ctx).Table("feature_definitions").Where("availability_status = ?", models.FeatureComingSoon).Count(&dto.ComingSoonFeatures)
	s.db.WithContext(ctx).Table("feature_definitions").Where("availability_status = ?", models.FeatureDisabled).Count(&dto.DisabledFeatures)

	if err := s.db.WithContext(ctx).
		Table("users u").
		Select(`
			u.id,
			u.full_name,
			u.email,
			u.role,
			u.account_status,
			COALESCE(p.code, 'free') AS plan_code,
			COALESCE(p.name, 'Free') AS plan_name,
			u.created_at
		`).
		Joins(`LEFT JOIN LATERAL (
			SELECT s.plan_id
			FROM subscriptions s
			WHERE s.user_id = u.id AND s.status = 'Active'
			ORDER BY s.created_at DESC
			LIMIT 1
		) active_sub ON true`).
		Joins("LEFT JOIN plans p ON p.id = active_sub.plan_id").
		Order("u.created_at DESC").
		Limit(5).
		Scan(&dto.RecentUsers).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	if err := s.db.WithContext(ctx).
		Table("payments py").
		Select(`
			py.id,
			u.email AS user_email,
			py.payment_gateway,
			py.external_transaction_id,
			py.amount,
			py.status,
			py.paid_at,
			py.created_at
		`).
		Joins("JOIN users u ON u.id = py.user_id").
		Order("py.created_at DESC").
		Limit(5).
		Scan(&dto.RecentPayments).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	return dto, nil
}

func (s *service) ListUsers(ctx context.Context, query PaginationQuery) ([]AdminUserRowDTO, response.Meta, error) {
	page, limit := query.Normalize()
	offset := (page - 1) * limit

	base := s.db.WithContext(ctx).
		Table("users u").
		Joins(`LEFT JOIN LATERAL (
			SELECT s.plan_id, s.status
			FROM subscriptions s
			WHERE s.user_id = u.id
			ORDER BY CASE WHEN s.status = 'Active' THEN 0 ELSE 1 END, s.created_at DESC
			LIMIT 1
		) latest_sub ON true`).
		Joins("LEFT JOIN plans p ON p.id = latest_sub.plan_id")

	if search := strings.TrimSpace(query.Search); search != "" {
		like := "%" + search + "%"
		base = base.Where("(u.full_name ILIKE ? OR u.email ILIKE ?)", like, like)
	}
	if role := strings.TrimSpace(query.Role); role != "" {
		base = base.Where("u.role = ?", role)
	}
	if status := strings.TrimSpace(query.Status); status != "" {
		base = base.Where("u.account_status = ?", status)
	}
	if planCode := strings.TrimSpace(query.PlanCode); planCode != "" {
		base = base.Where("COALESCE(p.code, 'free') = ?", planCode)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	rows := make([]AdminUserRowDTO, 0)
	if err := base.Select(`
			u.id,
			u.full_name,
			u.email,
			u.role,
			u.account_status,
			u.suspended_reason,
			COALESCE(p.code, 'free') AS plan_code,
			COALESCE(p.name, 'Free') AS plan_name,
			COALESCE(latest_sub.status, 'Active') AS subscription_status,
			(SELECT COUNT(*) FROM applications a WHERE a.user_id = u.id) AS applications_count,
			(SELECT COUNT(*) FROM cvs c WHERE c.user_id = u.id) AS cvs_count,
			u.created_at
		`).
		Order("u.created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(&rows).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	return rows, buildMeta(page, limit, total), nil
}

func (s *service) GetUserDetail(ctx context.Context, userID uuid.UUID) (*AdminUserDetailDTO, error) {
	var user models.User
	if err := s.db.WithContext(ctx).
		Select("id, full_name, email, role, account_status, suspended_reason, created_at, updated_at").
		Where("id = ?", userID).
		First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, apperrors.NotFound("Pengguna tidak ditemukan")
		}
		return nil, apperrors.Internal(err)
	}

	detail := &AdminUserDetailDTO{
		ID:              user.ID,
		FullName:        user.FullName,
		Email:           user.Email,
		Role:            user.Role,
		AccountStatus:   user.AccountStatus,
		SuspendedReason: user.SuspendedReason,
		CreatedAt:       user.CreatedAt,
		UpdatedAt:       user.UpdatedAt,
		Subscriptions:   []AdminUserSubscriptionDTO{},
		Payments:        []AdminRecentPaymentDTO{},
	}

	// Counts only — never inspect user's private application fields or CV binaries.
	s.db.WithContext(ctx).Table("applications").Where("user_id = ? AND deleted_at IS NULL", userID).Count(&detail.ActiveApplicationsCount)
	s.db.WithContext(ctx).Table("applications").Where("user_id = ? AND deleted_at IS NOT NULL", userID).Count(&detail.TrashedApplicationsCount)
	s.db.WithContext(ctx).Table("cvs").Where("user_id = ?", userID).Count(&detail.CVsCount)

	if err := s.db.WithContext(ctx).
		Table("subscriptions s").
		Select("s.id, s.plan_id, p.code AS plan_code, p.name AS plan_name, s.status, s.started_at, s.expires_at, s.auto_renew").
		Joins("JOIN plans p ON p.id = s.plan_id").
		Where("s.user_id = ?", userID).
		Order("s.created_at DESC").
		Scan(&detail.Subscriptions).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	if err := s.db.WithContext(ctx).
		Table("payments py").
		Select("py.id, u.email AS user_email, py.payment_gateway, py.external_transaction_id, py.amount, py.status, py.paid_at, py.created_at").
		Joins("JOIN users u ON u.id = py.user_id").
		Where("py.user_id = ?", userID).
		Order("py.created_at DESC").
		Limit(20).
		Scan(&detail.Payments).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	return detail, nil
}

func (s *service) UpdateUserStatus(ctx context.Context, adminID, targetUserID uuid.UUID, req UpdateUserStatusRequest, ip string) (*AdminUserDetailDTO, error) {
	status := strings.TrimSpace(req.AccountStatus)
	if status != models.AccountStatusActive && status != models.AccountStatusSuspended {
		return nil, apperrors.Validation("Validasi gagal", map[string]string{
			"account_status": "Status harus active atau suspended",
		})
	}
	if adminID == targetUserID && status == models.AccountStatusSuspended {
		return nil, apperrors.BadRequest("Anda tidak dapat menonaktifkan akun admin Anda sendiri")
	}

	var reason *string
	if status == models.AccountStatusSuspended && req.SuspendedReason != nil {
		trimmed := strings.TrimSpace(*req.SuspendedReason)
		if trimmed != "" {
			reason = &trimmed
		}
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing models.User
		if err := tx.Where("id = ?", targetUserID).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Pengguna tidak ditemukan")
			}
			return err
		}

		oldSnapshot := map[string]any{
			"account_status":   existing.AccountStatus,
			"suspended_reason": existing.SuspendedReason,
		}
		newSnapshot := map[string]any{
			"account_status":   status,
			"suspended_reason": reason,
		}

		now := time.Now().UTC()
		if err := tx.Model(&models.User{}).Where("id = ?", targetUserID).Updates(map[string]any{
			"account_status":   status,
			"suspended_reason": reason,
			"updated_at":       now,
		}).Error; err != nil {
			return err
		}

		if status == models.AccountStatusSuspended {
			if err := tx.Model(&models.RefreshToken{}).
				Where("user_id = ? AND revoked_at IS NULL", targetUserID).
				Update("revoked_at", now).Error; err != nil {
				return err
			}
		}

		entityID := targetUserID.String()
		return recordAuditLog(tx, adminID, "update_user_status", "user", &entityID, oldSnapshot, newSnapshot, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	return s.GetUserDetail(ctx, targetUserID)
}

func (s *service) DeleteUser(ctx context.Context, adminID, targetUserID uuid.UUID, ip string) error {
	if adminID == targetUserID {
		return apperrors.BadRequest("Anda tidak dapat menghapus akun admin Anda sendiri")
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var target models.User
		if err := tx.Select("id, email, role, account_status").Where("id = ?", targetUserID).First(&target).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Pengguna tidak ditemukan")
			}
			return err
		}

		if err := tx.Where("user_id = ?", targetUserID).Delete(&models.RefreshToken{}).Error; err != nil {
			return err
		}
		if err := tx.Where("user_id = ?", targetUserID).Delete(&models.Application{}).Error; err != nil {
			return err
		}
		if err := tx.Where("user_id = ?", targetUserID).Delete(&models.CV{}).Error; err != nil {
			return err
		}
		if err := tx.Where("id = ?", targetUserID).Delete(&models.User{}).Error; err != nil {
			return err
		}

		entityID := targetUserID.String()
		return recordAuditLog(tx, adminID, "delete_user", "user", &entityID, map[string]any{
			"email":          target.Email,
			"role":           target.Role,
			"account_status": target.AccountStatus,
		}, nil, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return appErr
		}
		return apperrors.Internal(err)
	}

	if err := s.storage.DeleteUserDir(targetUserID.String()); err != nil {
		s.log.Warn("failed removing deleted user storage dir", "target_user_id", targetUserID.String(), "error", err)
	}
	return nil
}

func (s *service) ListPlans(ctx context.Context) ([]AdminPlanDTO, error) {
	var plans []models.Plan
	if err := s.db.WithContext(ctx).Order("price ASC, created_at ASC").Find(&plans).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var features []models.FeatureDefinition
	if err := s.db.WithContext(ctx).Order("category ASC, name ASC").Find(&features).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var planFeatures []models.PlanFeature
	if err := s.db.WithContext(ctx).Find(&planFeatures).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	pfMap := make(map[string]models.PlanFeature, len(planFeatures))
	for _, pf := range planFeatures {
		pfMap[pf.PlanID.String()+":"+pf.FeatureCode] = pf
	}

	type subCountRow struct {
		PlanID uuid.UUID
		Total  int64
	}
	var subCounts []subCountRow
	s.db.WithContext(ctx).Table("subscriptions").
		Select("plan_id, COUNT(*) AS total").
		Where("status = ?", models.SubscriptionActive).
		Group("plan_id").
		Scan(&subCounts)
	countMap := make(map[uuid.UUID]int64, len(subCounts))
	for _, row := range subCounts {
		countMap[row.PlanID] = row.Total
	}

	out := make([]AdminPlanDTO, 0, len(plans))
	for _, p := range plans {
		feats := make([]PlanFeatureAssignmentDTO, 0, len(features))
		for _, f := range features {
			pf, ok := pfMap[p.ID.String()+":"+f.Code]
			feats = append(feats, PlanFeatureAssignmentDTO{
				FeatureCode:        f.Code,
				FeatureName:        f.Name,
				AvailabilityStatus: f.AvailabilityStatus,
				IsEnabled:          ok && pf.IsEnabled,
				UsageLimit:         pf.UsageLimit,
			})
		}

		out = append(out, AdminPlanDTO{
			ID:                    p.ID,
			Name:                  p.Name,
			Code:                  p.Code,
			Description:           p.Description,
			Price:                 p.Price,
			BillingPeriod:         p.BillingPeriod,
			MaxActiveApplications: p.MaxActiveApplications,
			MaxCVs:                p.MaxCVs,
			AIMonthlyQuota:        p.AIMonthlyQuota,
			IsActive:              p.IsActive,
			SubscribersCount:      countMap[p.ID],
			Features:              feats,
			CreatedAt:             p.CreatedAt,
			UpdatedAt:             p.UpdatedAt,
		})
	}

	return out, nil
}

func validBillingPeriod(period string) bool {
	return period == "free" || period == "monthly" || period == "yearly"
}

func (s *service) CreatePlan(ctx context.Context, adminID uuid.UUID, req CreatePlanRequest, ip string) (*AdminPlanDTO, error) {
	code := strings.ToLower(strings.TrimSpace(req.Code))
	period := strings.TrimSpace(req.BillingPeriod)
	if !validBillingPeriod(period) {
		return nil, apperrors.Validation("Validasi gagal", map[string]string{
			"billing_period": "Periode harus free, monthly, atau yearly",
		})
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	plan := models.Plan{
		ID:                    uuid.New(),
		Name:                  strings.TrimSpace(req.Name),
		Code:                  code,
		Description:           req.Description,
		Price:                 req.Price,
		BillingPeriod:         period,
		MaxActiveApplications: req.MaxActiveApplications,
		MaxCVs:                req.MaxCVs,
		AIMonthlyQuota:        req.AIMonthlyQuota,
		IsActive:              isActive,
		CreatedAt:             time.Now().UTC(),
		UpdatedAt:             time.Now().UTC(),
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&plan).Error; err != nil {
			var pgErr *pgconn.PgError
			if errors.As(err, &pgErr) && pgErr.Code == "23505" {
				return apperrors.Conflict("Kode paket sudah digunakan")
			}
			return err
		}

		var features []models.FeatureDefinition
		if err := tx.Find(&features).Error; err != nil {
			return err
		}
		for _, f := range features {
			pf := models.PlanFeature{
				ID:          uuid.New(),
				PlanID:      plan.ID,
				FeatureCode: f.Code,
				IsEnabled:   false,
				CreatedAt:   time.Now().UTC(),
				UpdatedAt:   time.Now().UTC(),
			}
			if err := tx.Create(&pf).Error; err != nil {
				return err
			}
		}

		entityID := plan.ID.String()
		return recordAuditLog(tx, adminID, "create_plan", "plan", &entityID, nil, plan, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	plansList, err := s.ListPlans(ctx)
	if err != nil {
		return nil, err
	}
	for _, item := range plansList {
		if item.ID == plan.ID {
			return &item, nil
		}
	}
	return nil, apperrors.NotFound("Paket tidak ditemukan setelah dibuat")
}

func (s *service) UpdatePlan(ctx context.Context, adminID, planID uuid.UUID, req UpdatePlanRequest, ip string) (*AdminPlanDTO, error) {
	period := strings.TrimSpace(req.BillingPeriod)
	if !validBillingPeriod(period) {
		return nil, apperrors.Validation("Validasi gagal", map[string]string{
			"billing_period": "Periode harus free, monthly, atau yearly",
		})
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing models.Plan
		if err := tx.Where("id = ?", planID).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Paket tidak ditemukan")
			}
			return err
		}

		updates := map[string]any{
			"name":                    strings.TrimSpace(req.Name),
			"description":             req.Description,
			"price":                   req.Price,
			"billing_period":          period,
			"max_active_applications": req.MaxActiveApplications,
			"max_cvs":                 req.MaxCVs,
			"ai_monthly_quota":        req.AIMonthlyQuota,
			"is_active":               req.IsActive,
			"updated_at":              time.Now().UTC(),
		}

		if err := tx.Model(&models.Plan{}).Where("id = ?", planID).Updates(updates).Error; err != nil {
			return err
		}

		entityID := planID.String()
		return recordAuditLog(tx, adminID, "update_plan", "plan", &entityID, existing, updates, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	plansList, err := s.ListPlans(ctx)
	if err != nil {
		return nil, err
	}
	for _, item := range plansList {
		if item.ID == planID {
			return &item, nil
		}
	}
	return nil, apperrors.NotFound("Paket tidak ditemukan")
}

func (s *service) UpdatePlanFeatures(ctx context.Context, adminID, planID uuid.UUID, req UpdatePlanFeaturesRequest, ip string) (*AdminPlanDTO, error) {
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var plan models.Plan
		if err := tx.Where("id = ?", planID).First(&plan).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Paket tidak ditemukan")
			}
			return err
		}

		var oldPF []models.PlanFeature
		if err := tx.Where("plan_id = ?", planID).Find(&oldPF).Error; err != nil {
			return err
		}

		now := time.Now().UTC()
		for _, item := range req.Features {
			var pf models.PlanFeature
			findErr := tx.Where("plan_id = ? AND feature_code = ?", planID, item.FeatureCode).First(&pf).Error
			if errors.Is(findErr, gorm.ErrRecordNotFound) {
				pf = models.PlanFeature{
					ID:          uuid.New(),
					PlanID:      planID,
					FeatureCode: item.FeatureCode,
					IsEnabled:   item.IsEnabled,
					UsageLimit:  item.UsageLimit,
					CreatedAt:   now,
					UpdatedAt:   now,
				}
				if err := tx.Create(&pf).Error; err != nil {
					return err
				}
			} else if findErr != nil {
				return findErr
			} else {
				if err := tx.Model(&models.PlanFeature{}).Where("id = ?", pf.ID).Updates(map[string]any{
					"is_enabled":  item.IsEnabled,
					"usage_limit": item.UsageLimit,
					"updated_at":  now,
				}).Error; err != nil {
					return err
				}
			}
		}

		entityID := planID.String()
		return recordAuditLog(tx, adminID, "update_plan_features", "plan_features", &entityID, oldPF, req.Features, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	plansList, err := s.ListPlans(ctx)
	if err != nil {
		return nil, err
	}
	for _, item := range plansList {
		if item.ID == planID {
			return &item, nil
		}
	}
	return nil, apperrors.NotFound("Paket tidak ditemukan")
}

func (s *service) ListFeatures(ctx context.Context) ([]AdminFeatureDTO, error) {
	var features []models.FeatureDefinition
	if err := s.db.WithContext(ctx).Order("category ASC, name ASC").Find(&features).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	var plans []models.Plan
	if err := s.db.WithContext(ctx).Find(&plans).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	planCodeByID := make(map[uuid.UUID]string, len(plans))
	for _, p := range plans {
		planCodeByID[p.ID] = p.Code
	}

	var planFeatures []models.PlanFeature
	if err := s.db.WithContext(ctx).Where("is_enabled = true").Find(&planFeatures).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	allowedMap := make(map[string][]string)
	for _, pf := range planFeatures {
		if code, ok := planCodeByID[pf.PlanID]; ok {
			allowedMap[pf.FeatureCode] = append(allowedMap[pf.FeatureCode], code)
		}
	}

	out := make([]AdminFeatureDTO, 0, len(features))
	for _, f := range features {
		allowed := allowedMap[f.Code]
		if allowed == nil {
			allowed = []string{}
		}
		out = append(out, AdminFeatureDTO{
			ID:                 f.ID,
			Code:               f.Code,
			Name:               f.Name,
			Description:        f.Description,
			Category:           f.Category,
			AvailabilityStatus: f.AvailabilityStatus,
			IsVisible:          f.IsVisible,
			AllowedPlans:       allowed,
			UpdatedAt:          f.UpdatedAt,
		})
	}
	return out, nil
}

func (s *service) UpdateFeature(ctx context.Context, adminID uuid.UUID, code string, req UpdateFeatureRequest, ip string) (*AdminFeatureDTO, error) {
	if !models.IsValidFeatureStatus(req.AvailabilityStatus) {
		return nil, apperrors.Validation("Validasi gagal", map[string]string{
			"availability_status": "Status harus Active, Under Development, Coming Soon, atau Disabled",
		})
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing models.FeatureDefinition
		if err := tx.Where("code = ?", code).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Fitur tidak ditemukan")
			}
			return err
		}

		updates := map[string]any{
			"availability_status": req.AvailabilityStatus,
			"updated_at":          time.Now().UTC(),
		}
		if req.IsVisible != nil {
			updates["is_visible"] = *req.IsVisible
		}
		if req.Name != nil && strings.TrimSpace(*req.Name) != "" {
			updates["name"] = strings.TrimSpace(*req.Name)
		}
		if req.Description != nil {
			updates["description"] = req.Description
		}

		if err := tx.Model(&models.FeatureDefinition{}).Where("code = ?", code).Updates(updates).Error; err != nil {
			return err
		}

		return recordAuditLog(tx, adminID, "update_feature_status", "feature_definition", &code, existing, updates, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	featuresList, err := s.ListFeatures(ctx)
	if err != nil {
		return nil, err
	}
	for _, f := range featuresList {
		if f.Code == code {
			return &f, nil
		}
	}
	return nil, apperrors.NotFound("Fitur tidak ditemukan")
}

func (s *service) ListSubscriptions(ctx context.Context, query PaginationQuery) ([]AdminSubscriptionRowDTO, response.Meta, error) {
	page, limit := query.Normalize()
	offset := (page - 1) * limit

	base := s.db.WithContext(ctx).
		Table("subscriptions s").
		Joins("JOIN users u ON u.id = s.user_id").
		Joins("JOIN plans p ON p.id = s.plan_id")

	if search := strings.TrimSpace(query.Search); search != "" {
		like := "%" + search + "%"
		base = base.Where("(u.full_name ILIKE ? OR u.email ILIKE ?)", like, like)
	}
	if status := strings.TrimSpace(query.Status); status != "" {
		base = base.Where("s.status = ?", status)
	}
	if planCode := strings.TrimSpace(query.PlanCode); planCode != "" {
		base = base.Where("p.code = ?", planCode)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	rows := make([]AdminSubscriptionRowDTO, 0)
	if err := base.Select(`
			s.id,
			s.user_id,
			u.full_name AS user_name,
			u.email AS user_email,
			s.plan_id,
			p.code AS plan_code,
			p.name AS plan_name,
			p.price,
			s.status,
			s.started_at,
			s.expires_at,
			s.auto_renew,
			s.created_at
		`).
		Order("s.created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(&rows).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	return rows, buildMeta(page, limit, total), nil
}

func validSubscriptionStatus(s string) bool {
	return s == models.SubscriptionPending ||
		s == models.SubscriptionActive ||
		s == models.SubscriptionExpired ||
		s == models.SubscriptionCancelled ||
		s == models.SubscriptionPastDue
}

func (s *service) UpdateSubscription(ctx context.Context, adminID, subID uuid.UUID, req UpdateSubscriptionRequest, ip string) (*AdminSubscriptionRowDTO, error) {
	if !validSubscriptionStatus(req.Status) {
		return nil, apperrors.Validation("Validasi gagal", map[string]string{
			"status": "Status langganan tidak valid",
		})
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing models.Subscription
		if err := tx.Where("id = ?", subID).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperrors.NotFound("Langganan tidak ditemukan")
			}
			return err
		}

		updates := map[string]any{
			"status":     req.Status,
			"updated_at": time.Now().UTC(),
		}
		if req.PlanID != nil {
			var plan models.Plan
			if err := tx.Where("id = ?", *req.PlanID).First(&plan).Error; err != nil {
				return apperrors.NotFound("Paket tujuan tidak ditemukan")
			}
			updates["plan_id"] = *req.PlanID
		}
		if req.ExpiresAt != nil {
			updates["expires_at"] = req.ExpiresAt
		}
		if req.AutoRenew != nil {
			updates["auto_renew"] = *req.AutoRenew
		}

		if err := tx.Model(&models.Subscription{}).Where("id = ?", subID).Updates(updates).Error; err != nil {
			return err
		}

		entityID := subID.String()
		return recordAuditLog(tx, adminID, "update_subscription", "subscription", &entityID, existing, updates, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	var row AdminSubscriptionRowDTO
	if err := s.db.WithContext(ctx).
		Table("subscriptions s").
		Select(`
			s.id,
			s.user_id,
			u.full_name AS user_name,
			u.email AS user_email,
			s.plan_id,
			p.code AS plan_code,
			p.name AS plan_name,
			p.price,
			s.status,
			s.started_at,
			s.expires_at,
			s.auto_renew,
			s.created_at
		`).
		Joins("JOIN users u ON u.id = s.user_id").
		Joins("JOIN plans p ON p.id = s.plan_id").
		Where("s.id = ?", subID).
		First(&row).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	return &row, nil
}

func (s *service) ListPayments(ctx context.Context, query PaginationQuery) ([]AdminPaymentRowDTO, response.Meta, error) {
	page, limit := query.Normalize()
	offset := (page - 1) * limit

	base := s.db.WithContext(ctx).
		Table("payments py").
		Joins("JOIN users u ON u.id = py.user_id").
		Joins("LEFT JOIN subscriptions s ON s.id = py.subscription_id").
		Joins("LEFT JOIN plans p ON p.id = s.plan_id")

	if search := strings.TrimSpace(query.Search); search != "" {
		like := "%" + search + "%"
		base = base.Where("(u.email ILIKE ? OR u.full_name ILIKE ? OR py.external_transaction_id ILIKE ?)", like, like, like)
	}
	if status := strings.TrimSpace(query.Status); status != "" {
		base = base.Where("py.status = ?", status)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	rows := make([]AdminPaymentRowDTO, 0)
	if err := base.Select(`
			py.id,
			py.user_id,
			u.full_name AS user_name,
			u.email AS user_email,
			py.subscription_id,
			COALESCE(p.name, '-') AS plan_name,
			py.payment_gateway,
			py.external_transaction_id,
			py.amount,
			py.status,
			py.paid_at,
			py.created_at
		`).
		Order("py.created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(&rows).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	return rows, buildMeta(page, limit, total), nil
}

func (s *service) GetAnalytics(ctx context.Context) (*AnalyticsDTO, error) {
	dto := &AnalyticsDTO{
		PlanBreakdown:  []PlanBreakdownItem{},
		DailySignups:   []DailySignupPoint{},
		MonthlyRevenue: []MonthlyRevenuePoint{},
	}

	s.db.WithContext(ctx).Table("users").Where("role = 'user'").Count(&dto.TotalUsers)
	s.db.WithContext(ctx).Table("subscriptions").Where("status = ?", models.SubscriptionActive).Count(&dto.ActiveSubscriptions)
	s.db.WithContext(ctx).
		Table("subscriptions s").
		Joins("JOIN plans p ON p.id = s.plan_id").
		Joins("JOIN users u ON u.id = s.user_id").
		Where("u.role = 'user' AND s.status = ? AND p.code <> 'free'", models.SubscriptionActive).
		Count(&dto.PaidUsers)

	if dto.TotalUsers > 0 {
		dto.FreeToProRate = math.Round((float64(dto.PaidUsers)/float64(dto.TotalUsers))*10000) / 100
	}

	s.db.WithContext(ctx).Table("payments").
		Select("COALESCE(SUM(amount), 0)").
		Where("status = ?", models.PaymentPaid).
		Scan(&dto.TotalRevenue)

	if err := s.db.WithContext(ctx).
		Table("plans p").
		Select("p.code AS plan_code, p.name AS plan_name, COUNT(s.id) AS users").
		Joins("LEFT JOIN subscriptions s ON s.plan_id = p.id AND s.status = 'Active'").
		Group("p.id, p.code, p.name, p.price").
		Order("p.price ASC").
		Scan(&dto.PlanBreakdown).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	if err := s.db.WithContext(ctx).
		Raw(`
			SELECT TO_CHAR(created_at::date, 'YYYY-MM-DD') AS date, COUNT(*) AS count
			FROM users
			WHERE created_at >= NOW() - INTERVAL '14 days'
			GROUP BY created_at::date
			ORDER BY created_at::date ASC
		`).
		Scan(&dto.DailySignups).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	if err := s.db.WithContext(ctx).
		Raw(`
			SELECT TO_CHAR(DATE_TRUNC('month', COALESCE(paid_at, created_at)), 'YYYY-MM') AS month,
			       COALESCE(SUM(amount), 0) AS revenue
			FROM payments
			WHERE status = 'Paid'
			  AND COALESCE(paid_at, created_at) >= NOW() - INTERVAL '6 months'
			GROUP BY DATE_TRUNC('month', COALESCE(paid_at, created_at))
			ORDER BY DATE_TRUNC('month', COALESCE(paid_at, created_at)) ASC
		`).
		Scan(&dto.MonthlyRevenue).Error; err != nil {
		return nil, apperrors.Internal(err)
	}

	return dto, nil
}

func (s *service) ListSettings(ctx context.Context) ([]SystemSettingDTO, error) {
	var rows []models.SystemSetting
	if err := s.db.WithContext(ctx).Order("key ASC").Find(&rows).Error; err != nil {
		return nil, apperrors.Internal(err)
	}
	out := make([]SystemSettingDTO, 0, len(rows))
	for _, r := range rows {
		out = append(out, SystemSettingDTO{
			Key:       r.Key,
			Value:     r.Value,
			UpdatedAt: r.UpdatedAt,
		})
	}
	return out, nil
}

var blockedSecretSettingFragments = []string{"secret", "password", "token", "private_key", "api_key"}

func (s *service) UpdateSettings(ctx context.Context, adminID uuid.UUID, req UpdateSettingsRequest, ip string) ([]SystemSettingDTO, error) {
	for k := range req.Settings {
		lower := strings.ToLower(strings.TrimSpace(k))
		for _, frag := range blockedSecretSettingFragments {
			if strings.Contains(lower, frag) {
				return nil, apperrors.BadRequest("Pengaturan sensitif atau API secret harus disimpan di environment server, bukan di database")
			}
		}
	}

	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var oldRows []models.SystemSetting
		if err := tx.Find(&oldRows).Error; err != nil {
			return err
		}
		oldMap := make(map[string]string, len(oldRows))
		for _, r := range oldRows {
			oldMap[r.Key] = r.Value
		}

		now := time.Now().UTC()
		for k, v := range req.Settings {
			key := strings.TrimSpace(k)
			if key == "" {
				continue
			}
			var existing models.SystemSetting
			if err := tx.Where("key = ?", key).First(&existing).Error; errors.Is(err, gorm.ErrRecordNotFound) {
				if err := tx.Create(&models.SystemSetting{
					Key:       key,
					Value:     v,
					UpdatedAt: now,
				}).Error; err != nil {
					return err
				}
			} else if err != nil {
				return err
			} else {
				if err := tx.Model(&models.SystemSetting{}).Where("key = ?", key).Updates(map[string]any{
					"value":      v,
					"updated_at": now,
				}).Error; err != nil {
					return err
				}
			}
		}

		return recordAuditLog(tx, adminID, "update_settings", "system_settings", nil, oldMap, req.Settings, ip)
	})
	if err != nil {
		var appErr *apperrors.AppError
		if errors.As(err, &appErr) {
			return nil, appErr
		}
		return nil, apperrors.Internal(err)
	}

	return s.ListSettings(ctx)
}

func (s *service) ListActivityLogs(ctx context.Context, query PaginationQuery) ([]ActivityLogDTO, response.Meta, error) {
	page, limit := query.Normalize()
	offset := (page - 1) * limit

	base := s.db.WithContext(ctx).
		Table("admin_activity_logs l").
		Joins("JOIN users u ON u.id = l.admin_user_id")

	if entity := strings.TrimSpace(query.Entity); entity != "" {
		base = base.Where("l.entity_type = ?", entity)
	}
	if search := strings.TrimSpace(query.Search); search != "" {
		like := "%" + search + "%"
		base = base.Where("(l.action ILIKE ? OR l.entity_type ILIKE ? OR u.email ILIKE ?)", like, like, like)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	rows := make([]ActivityLogDTO, 0)
	if err := base.Select(`
			l.id,
			l.admin_user_id AS admin_id,
			u.email AS admin_email,
			u.full_name AS admin_name,
			l.action,
			l.entity_type,
			l.entity_id,
			l.old_values,
			l.new_values,
			l.ip_address,
			l.created_at
		`).
		Order("l.created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(&rows).Error; err != nil {
		return nil, response.Meta{}, apperrors.Internal(err)
	}

	return rows, buildMeta(page, limit, total), nil
}
