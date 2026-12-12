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
	enabled, keyEnc, modelName, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return model.AssistantSettingsPublic{}, err
	}
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	hasKey := keyEnc != "" || s.cfg.OpenAIAPIKey != ""
	return model.AssistantSettingsPublic{
		Enabled:   enabled,
		HasAPIKey: hasKey,
		Model:     modelName,
	}, nil
}

func (s *AdminService) SaveAssistant(ctx context.Context, in model.AssistantSettings) error {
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
	} else {
		_, keyEnc, _, _ = s.authRepo.AssistantFromDB(ctx)
	}

	hasKey := keyEnc != "" || s.cfg.OpenAIAPIKey != ""
	if in.Enabled && !hasKey {
		return fmt.Errorf("API key OpenAI wajib jika asisten diaktifkan")
	}

	return s.authRepo.SaveAssistant(ctx, in.Enabled, keyEnc, modelName)
}