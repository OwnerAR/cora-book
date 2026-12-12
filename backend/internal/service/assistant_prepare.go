package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/assistant"
	"github.com/qora-book/qora-book/backend/internal/model"
)

type preparedChat struct {
	apiKey    string
	modelName string
	msgs      []map[string]string
}

func (s *AssistantService) prepareChat(ctx context.Context, userID string, req model.AssistantChatRequest) (preparedChat, error) {
	var out preparedChat
	if strings.TrimSpace(userID) == "" {
		return out, fmt.Errorf("sesi tidak valid")
	}
	ok, err := s.isOperational(ctx)
	if err != nil {
		return out, err
	}
	if !ok {
		return out, fmt.Errorf("Asisten belum diaktifkan")
	}
	if !s.limiter.allow(userID) {
		return out, fmt.Errorf("Batas pertanyaan per jam tercapai — coba lagi nanti")
	}
	if len(req.Messages) == 0 {
		return out, fmt.Errorf("pesan wajib diisi")
	}
	if len(req.Messages) > assistantMaxMessages {
		return out, fmt.Errorf("terlalu banyak pesan dalam satu percakapan")
	}

	apiKey, modelName, err := s.resolveOpenAI(ctx)
	if err != nil {
		return out, err
	}

	msgs := make([]map[string]string, 0, len(req.Messages)+1)
	msgs = append(msgs, map[string]string{"role": "system", "content": assistant.SystemPrompt()})
	for _, m := range req.Messages {
		role := strings.TrimSpace(m.Role)
		content := strings.TrimSpace(m.Content)
		if role != "user" && role != "assistant" {
			return out, fmt.Errorf("peran pesan tidak valid")
		}
		if content == "" {
			return out, fmt.Errorf("isi pesan tidak boleh kosong")
		}
		if len(content) > assistantMaxContentLen {
			return out, fmt.Errorf("pesan terlalu panjang")
		}
		msgs = append(msgs, map[string]string{"role": role, "content": content})
	}

	out.apiKey = apiKey
	out.modelName = modelName
	out.msgs = msgs
	return out, nil
}

type assistantSSEPayload struct {
	Type    string `json:"type"`
	Content string `json:"content,omitempty"`
	Message string `json:"message,omitempty"`
}

type assistantSSEWriter interface {
	WriteEvent(p assistantSSEPayload) error
	Flush()
}