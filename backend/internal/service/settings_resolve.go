package service

import (
	"context"
	"strconv"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/mailer"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

func (s *AuthService) resolveMailerForOrg(ctx context.Context, organizationID string) (mailer.Config, error) {
	host, user, passEnc, fromEmail, fromName, port, useTLS, err := s.authRepo.SmtpFromTenant(ctx, organizationID)
	if err != nil {
		return mailer.Config{}, err
	}
	if host != "" && port > 0 {
		pass := ""
		if passEnc != "" {
			pass, err = auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, passEnc)
			if err != nil {
				return mailer.Config{}, err
			}
		}
		return mailer.Config{
			Host: host, Port: port, Username: user, Password: pass,
			FromEmail: fromEmail, FromName: fromName, UseTLS: useTLS,
		}, nil
	}
	return s.resolvePlatformMailer(ctx)
}

func (s *AuthService) resolvePlatformMailer(ctx context.Context) (mailer.Config, error) {
	host, user, passEnc, fromEmail, fromName, port, useTLS, err := s.authRepo.SmtpFromDB(ctx)
	if err != nil {
		return mailer.Config{}, err
	}
	pass := ""
	if passEnc != "" {
		pass, err = auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, passEnc)
		if err != nil {
			return mailer.Config{}, err
		}
	}
	if host != "" && port > 0 {
		return mailer.Config{
			Host: host, Port: port, Username: user, Password: pass,
			FromEmail: fromEmail, FromName: fromName, UseTLS: useTLS,
		}, nil
	}
	return mailer.Config{
		Host:      s.cfg.SMTPHost,
		Port:      s.cfg.SMTPPort,
		Username:  s.cfg.SMTPUsername,
		Password:  s.cfg.SMTPPassword,
		FromEmail: s.cfg.SMTPFromEmail,
		FromName:  s.cfg.SMTPFromName,
		UseTLS:    s.cfg.SMTPUseTLS,
	}, nil
}

func (s *AuthService) resolveOpenAIForOrg(ctx context.Context, organizationID string) (apiKey, modelName string, err error) {
	tenantOn, tenantKey, tenantModel, err := s.authRepo.AssistantFromTenant(ctx, organizationID)
	if err != nil {
		return "", "", err
	}
	platformOn, platformKey, platformModel, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return "", "", err
	}
	modelName = tenantModel
	if modelName == "" {
		modelName = platformModel
	}
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	useTenant := tenantOn || !platformOn
	if useTenant && tenantKey != "" {
		plain, err := auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, tenantKey)
		if err != nil {
			return "", "", err
		}
		return plain, modelName, nil
	}
	if platformOn && platformKey != "" {
		plain, err := auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, platformKey)
		if err != nil {
			return "", "", err
		}
		return plain, modelName, nil
	}
	if tenantOn && tenantKey == "" && platformKey != "" {
		plain, err := auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, platformKey)
		if err != nil {
			return "", "", err
		}
		return plain, modelName, nil
	}
	if s.cfg.OpenAIAPIKey != "" && (tenantOn || platformOn) {
		return s.cfg.OpenAIAPIKey, modelName, nil
	}
	return "", "", repository.ErrNotFound
}

func (s *AuthService) assistantOperationalForOrg(ctx context.Context, organizationID string) (bool, error) {
	tenantOn, tenantKey, _, err := s.authRepo.AssistantFromTenant(ctx, organizationID)
	if err != nil {
		return false, err
	}
	platformOn, platformKey, _, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return false, err
	}
	hasKey := tenantKey != "" || platformKey != "" || s.cfg.OpenAIAPIKey != ""
	if tenantOn && hasKey {
		return true, nil
	}
	if platformOn && hasKey {
		return true, nil
	}
	return false, nil
}

func publicRegistrationFromDB(ctx context.Context, authRepo *repository.AuthRepository, cfgPublic bool) bool {
	v, err := authRepo.GetSetting(ctx, "public_registration_enabled")
	if err == nil && (v == "true" || v == "1") {
		return true
	}
	if err == nil && (v == "false" || v == "0") {
		return false
	}
	return cfgPublic
}

func billingGraceDays(ctx context.Context, authRepo *repository.AuthRepository) int {
	v, _ := authRepo.GetSetting(ctx, "billing_grace_days")
	n, _ := strconv.Atoi(v)
	if n <= 0 {
		return 3
	}
	return n
}