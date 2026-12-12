package service

import (
	"testing"
	"time"
)

func TestAssistantRateLimiter(t *testing.T) {
	lim := newAssistantRateLimiter(2, time.Hour)
	if !lim.allow("u1") || !lim.allow("u1") {
		t.Fatal("expected first two allows")
	}
	if lim.allow("u1") {
		t.Fatal("expected third blocked")
	}
	if !lim.allow("u2") {
		t.Fatal("expected different user allowed")
	}
}