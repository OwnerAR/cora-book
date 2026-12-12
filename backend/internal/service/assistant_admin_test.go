package service

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/config"
)

func TestAllowedOpenAIModels(t *testing.T) {
	if _, ok := allowedOpenAIModels["gpt-4o-mini"]; !ok {
		t.Fatal("expected gpt-4o-mini")
	}
	_ = config.Load()
}