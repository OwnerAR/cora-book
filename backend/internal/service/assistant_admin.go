package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
)

var allowedOpenAIModels = map[string]struct{}{
	"gpt-4o-mini":  {},
	"gpt-4o":       {},
	"gpt-4.1-mini": {},
	"gpt-4.1":      {},
}

func (s *AdminService) GetAssistantPublic(ctx context.Context) (model.AssistantSettingsPublic, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.AssistantSettingsPublic{}, err
	}
	enabled, keyEnc, modelName, err := s.authRepo.AssistantFromTenant(ctx, orgID)
	if err != nil {
		return model.AssistantSettingsPublic{}, err
	}
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	platformOn, pKey, pModel, _ := s.authRepo.AssistantFromDB(ctx)
	if modelName == "" && pModel != "" {
		modelName = pModel
	}
	hasKey := keyEnc != "" || (platformOn && pKey != "") || s.cfg.OpenAIAPIKey != ""
	return model.AssistantSettingsPublic{
		Enabled:   enabled,
		HasAPIKey: hasKey,
		Model:     modelName,
	}, nil
}

func (s *AdminService) SavePlatformAssistant(ctx context.Context, in model.AssistantSettings) error {
	return s.saveAssistantKeys(ctx, in, true)
}

func (s *AdminService) SaveAssistant(ctx context.Context, in model.AssistantSettings) error {
	return s.saveAssistantKeys(ctx, in, false)
}

func (s *AdminService) saveAssistantKeys(ctx context.Context, in model.AssistantSettings, platform bool) error {
	modelName := strings.TrimSpace(in.Model)
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	if _, ok := allowedOpenAIModels[modelName]; !ok {
		return fmt.Errorf("model OpenAI tidak didukung")
	}

	keyEnc := ""
	if strings.TrimSpace(in.APIKey) != "" {
		enc, err := auth.EncryptAESGCM(s.cfg.SettingsEncryptionKey, strings.TrimSpace(in.APIKey))
		if err != nil {
			return err
		}
		keyEnc = enc
	} else if platform {
		_, keyEnc, _, _ = s.authRepo.AssistantFromDB(ctx)
	} else {
		orgID, _ := organizationFromContext(ctx)
		_, keyEnc, _, _ = s.authRepo.AssistantFromTenant(ctx, orgID)
	}

	hasKey := keyEnc != "" || s.cfg.OpenAIAPIKey != ""
	if !platform {
		pOn, pKey, _, _ := s.authRepo.AssistantFromDB(ctx)
		if pOn && pKey != "" {
			hasKey = true
		}
	}
	if in.Enabled && !hasKey {
		return fmt.Errorf("API key OpenAI wajib jika asisten diaktifkan")
	}
	if platform {
		return s.authRepo.SaveAssistant(ctx, in.Enabled, keyEnc, modelName)
	}
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return err
	}
	return s.authRepo.SaveTenantAssistant(ctx, orgID, in.Enabled, keyEnc, modelName)
}