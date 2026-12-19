package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	firebasevalidate "github.com/qora-book/qora-book/backend/internal/firebase"
	"github.com/qora-book/qora-book/backend/internal/mailer"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

type PlatformService struct {
	authRepo *repository.AuthRepository
	authSvc  *AuthService
	cfg      config.Config
}

func NewPlatformService(authRepo *repository.AuthRepository, authSvc *AuthService, cfg config.Config) *PlatformService {
	return &PlatformService{authRepo: authRepo, authSvc: authSvc, cfg: cfg}
}

func (s *PlatformService) BootstrapSuperAdmin(ctx context.Context, token, name, email, phone, password string) (model.User, error) {
	if s.cfg.SuperAdminBootstrapToken == "" || token != s.cfg.SuperAdminBootstrapToken {
		return model.User{}, fmt.Errorf("token bootstrap super admin tidak valid")
	}
	n, err := s.authRepo.CountSuperAdmins(ctx)
	if err != nil {
		return model.User{}, err
	}
	if n > 0 {
		return model.User{}, fmt.Errorf("super admin sudah ada")
	}
	if email == "" {
		email = s.cfg.SuperAdminEmail
	}
	if password == "" {
		password = s.cfg.SuperAdminPassword
	}
	if name == "" {
		name = s.cfg.SuperAdminName
	}
	if email == "" || password == "" {
		return model.User{}, fmt.Errorf("email dan password wajib diisi")
	}
	if len(password) < 8 {
		return model.User{}, fmt.Errorf("password minimal 8 karakter")
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return model.User{}, err
	}
	return s.authRepo.CreateSuperAdmin(ctx, s.cfg.PlatformOrgSlug, name, email, phone, hash)
}

func (s *PlatformService) ListOrganizations(ctx context.Context) ([]model.OrganizationSummary, error) {
	return s.authRepo.ListOrganizations(ctx)
}

func (s *PlatformService) PatchOrganization(ctx context.Context, id string, in model.PatchOrganizationInput) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return fmt.Errorf("usaha tidak ditemukan")
	}
	patch := in
	if in.PlanID != nil {
		planID := strings.TrimSpace(*in.PlanID)
		if planID == "" {
			return fmt.Errorf("paket tidak valid")
		}
		plan, err := s.authRepo.GetBillingPlanByID(ctx, planID)
		if err != nil {
			return fmt.Errorf("paket tidak ditemukan")
		}
		patch.PlanID = &planID
		skipAutoExpires := in.ClearPlanExpiresAt != nil && *in.ClearPlanExpiresAt
		if in.PlanExpiresAt == nil && !skipAutoExpires {
			patch = applyOrganizationPatchDefaults(patch, &plan)
		}
	}
	if in.Status != nil {
		st := strings.TrimSpace(*in.Status)
		if st != "active" && st != "suspended" {
			return fmt.Errorf("status usaha tidak valid")
		}
		patch.Status = &st
	}
	if in.BillingStatus != nil {
		bs := strings.TrimSpace(*in.BillingStatus)
		switch bs {
		case "trialing", "active", "past_due", "cancelled":
			patch.BillingStatus = &bs
		default:
			return fmt.Errorf("status tagihan tidak valid")
		}
	}
	if in.PlanExpiresAt != nil {
		t := in.PlanExpiresAt.UTC()
		patch.PlanExpiresAt = &t
	}
	if in.ClearPlanExpiresAt != nil {
		patch.ClearPlanExpiresAt = in.ClearPlanExpiresAt
	}
	return s.authRepo.PatchOrganization(ctx, id, patch)
}

func (s *PlatformService) ListPlans(ctx context.Context) ([]model.BillingPlan, error) {
	return s.authRepo.ListBillingPlans(ctx, false)
}

func (s *PlatformService) SavePlan(ctx context.Context, id string, in model.BillingPlanInput) (model.BillingPlan, error) {
	in.Code = strings.TrimSpace(strings.ToLower(in.Code))
	in.Name = strings.TrimSpace(in.Name)
	if in.Code == "" || in.Name == "" {
		return model.BillingPlan{}, fmt.Errorf("kode dan nama paket wajib")
	}
	return s.authRepo.UpsertBillingPlan(ctx, id, in)
}

func (s *PlatformService) ListInvoices(ctx context.Context) ([]model.BillingInvoice, error) {
	return s.authRepo.ListAllInvoices(ctx)
}

func (s *PlatformService) GetRegistrationSettings(ctx context.Context) (model.PlatformRegistrationSettings, error) {
	return model.PlatformRegistrationSettings{
		PublicRegistrationEnabled: publicRegistrationFromDB(ctx, s.authRepo, s.cfg.PublicRegistrationEnabled),
	}, nil
}

func (s *PlatformService) SaveRegistrationSettings(ctx context.Context, in model.PlatformRegistrationSettings) error {
	return s.authRepo.SetSetting(ctx, "public_registration_enabled", boolStr(in.PublicRegistrationEnabled))
}

func (s *PlatformService) GetBillingSettings(ctx context.Context) (model.PlatformBillingSettings, error) {
	clientKey, _ := s.authRepo.GetSetting(ctx, "midtrans_client_key")
	if clientKey == "" {
		clientKey = s.cfg.MidtransClientKey
	}
	enc, _ := s.authRepo.GetSetting(ctx, "midtrans_server_key_enc")
	prod, _ := s.authRepo.GetSetting(ctx, "midtrans_is_production")
	return model.PlatformBillingSettings{
		ClientKey:    clientKey,
		HasServerKey: enc != "" || s.cfg.MidtransServerKey != "",
		IsProduction: prod == "true" || s.cfg.MidtransIsProduction,
		GraceDays:    billingGraceDays(ctx, s.authRepo),
	}, nil
}

func (s *PlatformService) SaveBillingSettings(ctx context.Context, clientKey, serverKey string, isProduction bool, graceDays int) error {
	if clientKey != "" {
		if err := s.authRepo.SetSetting(ctx, "midtrans_client_key", clientKey); err != nil {
			return err
		}
	}
	if serverKey != "" {
		enc, err := auth.EncryptAESGCM(s.cfg.SettingsEncryptionKey, serverKey)
		if err != nil {
			return err
		}
		if err := s.authRepo.SetSetting(ctx, "midtrans_server_key_enc", enc); err != nil {
			return err
		}
	}
	if err := s.authRepo.SetSetting(ctx, "midtrans_is_production", boolStr(isProduction)); err != nil {
		return err
	}
	if graceDays > 0 {
		return s.authRepo.SetSetting(ctx, "billing_grace_days", fmt.Sprintf("%d", graceDays))
	}
	return nil
}

func (s *PlatformService) GetSMTPPublic(ctx context.Context) (model.SMTPSettingsPublic, error) {
	return s.platformSMTPPublic(ctx)
}

func (s *PlatformService) SaveSMTP(ctx context.Context, in model.SMTPSettings) error {
	if in.Host == "" || in.Port <= 0 || in.FromEmail == "" {
		return fmt.Errorf("host, port, dan email pengirim wajib diisi")
	}
	passEnc := ""
	if in.Password != "" {
		enc, err := auth.EncryptAESGCM(s.cfg.SettingsEncryptionKey, in.Password)
		if err != nil {
			return err
		}
		passEnc = enc
	} else {
		_, _, oldEnc, _, _, _, _, _ := s.authRepo.SmtpFromDB(ctx)
		passEnc = oldEnc
	}
	return s.authRepo.SaveSMTP(ctx, in.Host, in.Port, in.Username, passEnc, in.FromEmail, in.FromName, in.UseTLS)
}

func (s *PlatformService) GetAssistantPublic(ctx context.Context) (model.AssistantSettingsPublic, error) {
	enabled, keyEnc, modelName, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return model.AssistantSettingsPublic{}, err
	}
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	return model.AssistantSettingsPublic{
		Enabled: enabled, HasAPIKey: keyEnc != "" || s.cfg.OpenAIAPIKey != "", Model: modelName,
	}, nil
}

func (s *PlatformService) SaveAssistant(ctx context.Context, in model.AssistantSettings) error {
	admin := NewAdminService(s.authRepo, nil, s.authSvc, nil, s.cfg)
	return admin.SavePlatformAssistant(ctx, in)
}

func (s *PlatformService) TestSMTP(ctx context.Context, toEmail string) error {
	mcfg, err := s.authSvc.resolvePlatformMailer(ctx)
	if err != nil || !mcfg.Valid() {
		return fmt.Errorf("SMTP belum lengkap")
	}
	return mailer.SendTest(mcfg, toEmail)
}

func (s *PlatformService) platformSMTPPublic(ctx context.Context) (model.SMTPSettingsPublic, error) {
	host, user, passEnc, fromEmail, fromName, port, useTLS, err := s.authRepo.SmtpFromDB(ctx)
	if err != nil {
		return model.SMTPSettingsPublic{}, err
	}
	if host == "" {
		return model.SMTPSettingsPublic{
			Host: s.cfg.SMTPHost, Port: s.cfg.SMTPPort, Username: s.cfg.SMTPUsername,
			HasPassword: s.cfg.SMTPPassword != "", FromEmail: s.cfg.SMTPFromEmail,
			FromName: s.cfg.SMTPFromName, UseTLS: s.cfg.SMTPUseTLS,
		}, nil
	}
	return model.SMTPSettingsPublic{
		Host: host, Port: port, Username: user, HasPassword: passEnc != "",
		FromEmail: fromEmail, FromName: fromName, UseTLS: useTLS,
	}, nil
}

func (s *PlatformService) GetFirebaseSettings(ctx context.Context) (model.PlatformFirebaseSettings, error) {
	globalOn := firebaseEnabledFrom(ctx, s.authRepo)
	apiKey, authDomain, projectID, messagingSenderID := firebaseSharedFromDB(ctx, s.authRepo)
	webAppID, _ := s.authRepo.GetSetting(ctx, keyFirebaseWebAppID)
	webMeas, _ := s.authRepo.GetSetting(ctx, keyFirebaseWebMeasurementID)
	landAppID, _ := s.authRepo.GetSetting(ctx, keyFirebaseLandingAppID)
	landMeas, _ := s.authRepo.GetSetting(ctx, keyFirebaseLandingMeasurementID)
	enc, _ := s.authRepo.GetSetting(ctx, keyFirebaseServiceAccountEnc)
	return model.PlatformFirebaseSettings{
		Enabled:                  globalOn,
		APIKey:                   apiKey,
		AuthDomain:               authDomain,
		ProjectID:                projectID,
		MessagingSenderID:        messagingSenderID,
		WebAppID:                 webAppID,
		WebMeasurementID:         webMeas,
		LandingAppID:             landAppID,
		LandingMeasurementID:       landMeas,
		ServiceAccountConfigured: enc != "",
	}, nil
}

func (s *PlatformService) SaveFirebaseSettings(ctx context.Context, in model.PlatformFirebaseSettingsInput) error {
	if in.Enabled {
		if strings.TrimSpace(in.APIKey) == "" || strings.TrimSpace(in.ProjectID) == "" {
			return fmt.Errorf("API Key dan Project ID wajib jika Firebase diaktifkan")
		}
	}
	if strings.TrimSpace(in.ServiceAccountJSON) != "" {
		if err := firebasevalidate.ValidateServiceAccountJSON(in.ServiceAccountJSON, in.ProjectID); err != nil {
			return err
		}
		enc, err := auth.EncryptAESGCM(s.cfg.SettingsEncryptionKey, in.ServiceAccountJSON)
		if err != nil {
			return err
		}
		if err := s.authRepo.SetSetting(ctx, keyFirebaseServiceAccountEnc, enc); err != nil {
			return err
		}
	}
	updates := map[string]string{
		keyFirebaseEnabled:            boolStr(in.Enabled),
		keyFirebaseAPIKey:             strings.TrimSpace(in.APIKey),
		keyFirebaseAuthDomain:         strings.TrimSpace(in.AuthDomain),
		keyFirebaseProjectID:          strings.TrimSpace(in.ProjectID),
		keyFirebaseMessagingSenderID:  strings.TrimSpace(in.MessagingSenderID),
		keyFirebaseWebAppID:           strings.TrimSpace(in.WebAppID),
		keyFirebaseWebMeasurementID:   strings.TrimSpace(in.WebMeasurementID),
		keyFirebaseLandingAppID:       strings.TrimSpace(in.LandingAppID),
		keyFirebaseLandingMeasurementID: strings.TrimSpace(in.LandingMeasurementID),
	}
	for k, v := range updates {
		if err := s.authRepo.SetSetting(ctx, k, v); err != nil {
			return err
		}
	}
	return nil
}

func (s *PlatformService) resolveMidtransServerKey(ctx context.Context) (string, bool, error) {
	enc, _ := s.authRepo.GetSetting(ctx, "midtrans_server_key_enc")
	prod, _ := s.authRepo.GetSetting(ctx, "midtrans_is_production")
	key := s.cfg.MidtransServerKey
	if enc != "" {
		plain, err := auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, enc)
		if err != nil {
			return "", false, err
		}
		key = plain
	}
	isProd := prod == "true" || s.cfg.MidtransIsProduction
	return key, isProd, nil
}