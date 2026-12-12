package service

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

const (
	assistantMaxMessages   = 20
	assistantMaxContentLen = 4000
	assistantRatePerHour   = 30
)

type AssistantService struct {
	authRepo   *repository.AuthRepository
	cfg        config.Config
	httpClient *http.Client
	openAIBase string

	limiter *assistantRateLimiter
}

func NewAssistantService(authRepo *repository.AuthRepository, cfg config.Config) *AssistantService {
	return &AssistantService{
		authRepo:   authRepo,
		cfg:        cfg,
		httpClient: &http.Client{Timeout: 75 * time.Second},
		openAIBase: "https://api.openai.com",
		limiter:    newAssistantRateLimiter(assistantRatePerHour, time.Hour),
	}
}

func (s *AssistantService) Status(ctx context.Context) (model.AssistantStatus, error) {
	ok, err := s.isOperational(ctx)
	if err != nil {
		return model.AssistantStatus{}, err
	}
	return model.AssistantStatus{Enabled: ok}, nil
}

func (s *AssistantService) Chat(ctx context.Context, userID string, req model.AssistantChatRequest) (string, error) {
	prep, err := s.prepareChat(ctx, userID, req)
	if err != nil {
		return "", err
	}

	body := map[string]any{
		"model":       prep.modelName,
		"messages":    prep.msgs,
		"temperature": 0.3,
	}
	raw, err := json.Marshal(body)
	if err != nil {
		return "", err
	}

	url := strings.TrimSuffix(s.openAIBase, "/") + "/v1/chat/completions"
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+prep.apiKey)

	resp, err := s.httpClient.Do(httpReq)
	if err != nil {
		return "", fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}

	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(respBody, &parsed); err != nil {
		return "", fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	if len(parsed.Choices) == 0 || strings.TrimSpace(parsed.Choices[0].Message.Content) == "" {
		return "", fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	return strings.TrimSpace(parsed.Choices[0].Message.Content), nil
}

func (s *AssistantService) isOperational(ctx context.Context) (bool, error) {
	enabled, keyEnc, _, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return false, err
	}
	if !enabled {
		return false, nil
	}
	if keyEnc != "" || s.cfg.OpenAIAPIKey != "" {
		return true, nil
	}
	return false, nil
}

func (s *AssistantService) resolveOpenAI(ctx context.Context) (apiKey, modelName string, err error) {
	_, keyEnc, modelName, err := s.authRepo.AssistantFromDB(ctx)
	if err != nil {
		return "", "", err
	}
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}
	if keyEnc != "" {
		plain, err := auth.DecryptAESGCM(s.cfg.SettingsEncryptionKey, keyEnc)
		if err != nil {
			return "", "", fmt.Errorf("konfigurasi AI tidak valid")
		}
		return plain, modelName, nil
	}
	if s.cfg.OpenAIAPIKey != "" {
		return s.cfg.OpenAIAPIKey, modelName, nil
	}
	return "", "", fmt.Errorf("API key OpenAI belum dikonfigurasi")
}

type assistantRateLimiter struct {
	mu    sync.Mutex
	limit int
	window time.Duration
	entries map[string]*rateEntry
}

type rateEntry struct {
	count int
	start time.Time
}

func newAssistantRateLimiter(limit int, window time.Duration) *assistantRateLimiter {
	return &assistantRateLimiter{
		limit:   limit,
		window:  window,
		entries: make(map[string]*rateEntry),
	}
}

func (r *assistantRateLimiter) allow(userID string) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now()
	e, ok := r.entries[userID]
	if !ok || now.Sub(e.start) >= r.window {
		r.entries[userID] = &rateEntry{count: 1, start: now}
		return true
	}
	if e.count >= r.limit {
		return false
	}
	e.count++
	return true
}