package service

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/model"
)

type httpSSEWriter struct {
	w       http.ResponseWriter
	flusher http.Flusher
}

func newHTTPSSEWriter(w http.ResponseWriter) (httpSSEWriter, error) {
	fl, ok := w.(http.Flusher)
	if !ok {
		return httpSSEWriter{}, fmt.Errorf("streaming tidak didukung")
	}
	return httpSSEWriter{w: w, flusher: fl}, nil
}

func (s httpSSEWriter) WriteEvent(p assistantSSEPayload) error {
	raw, err := json.Marshal(p)
	if err != nil {
		return err
	}
	if _, err := fmt.Fprintf(s.w, "data: %s\n\n", raw); err != nil {
		return err
	}
	s.Flush()
	return nil
}

func (s httpSSEWriter) Flush() {
	s.flusher.Flush()
}

// WriteAssistantSSEError mengirim event error setelah header SSE dikirim.
func WriteAssistantSSEError(w http.ResponseWriter, msg string) {
	sse, err := newHTTPSSEWriter(w)
	if err != nil {
		return
	}
	_ = sse.WriteEvent(assistantSSEPayload{Type: "error", Message: msg})
}

// ChatStream menulis jawaban OpenAI ke klien sebagai SSE.
func (s *AssistantService) ChatStream(ctx context.Context, userID string, req model.AssistantChatRequest, w http.ResponseWriter) error {
	prep, err := s.prepareChat(ctx, userID, req)
	if err != nil {
		return err
	}

	sse, err := newHTTPSSEWriter(w)
	if err != nil {
		return err
	}

	body := map[string]any{
		"model":       prep.modelName,
		"messages":    prep.msgs,
		"temperature": 0.3,
		"stream":      true,
	}
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}

	url := strings.TrimSuffix(s.openAIBase, "/") + "/v1/chat/completions"
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(raw))
	if err != nil {
		return err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+prep.apiKey)

	resp, err := s.httpClient.Do(httpReq)
	if err != nil {
		return fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}

	scanner := bufio.NewScanner(resp.Body)
	scanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)
	var full strings.Builder
	gotToken := false

	for scanner.Scan() {
		line := scanner.Text()
		if !strings.HasPrefix(line, "data: ") {
			continue
		}
		payload := strings.TrimSpace(strings.TrimPrefix(line, "data: "))
		if payload == "[DONE]" {
			break
		}
		var chunk struct {
			Choices []struct {
				Delta struct {
					Content string `json:"content"`
				} `json:"delta"`
			} `json:"choices"`
		}
		if err := json.Unmarshal([]byte(payload), &chunk); err != nil {
			continue
		}
		if len(chunk.Choices) == 0 {
			continue
		}
		delta := chunk.Choices[0].Delta.Content
		if delta == "" {
			continue
		}
		gotToken = true
		full.WriteString(delta)
		if err := sse.WriteEvent(assistantSSEPayload{Type: "delta", Content: delta}); err != nil {
			return err
		}
	}
	if err := scanner.Err(); err != nil && err != io.EOF {
		return fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	if !gotToken || strings.TrimSpace(full.String()) == "" {
		return fmt.Errorf("Gagal menghubungi AI — coba lagi")
	}
	return sse.WriteEvent(assistantSSEPayload{Type: "done"})
}