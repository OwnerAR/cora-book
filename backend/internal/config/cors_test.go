package config

import (
	"net/http"
	"testing"
)

func TestParseCORSAllowedOriginsDefault(t *testing.T) {
	t.Setenv("CORS_ALLOWED_ORIGINS", "")
	got := parseCORSAllowedOrigins()
	if len(got) != 2 {
		t.Fatalf("default len %d", len(got))
	}
}

func TestParseCORSAllowedOriginsList(t *testing.T) {
	t.Setenv("CORS_ALLOWED_ORIGINS", " https://cora-book.vercel.app,https://app.example.com/ ")
	got := parseCORSAllowedOrigins()
	if len(got) != 2 || got[0] != "https://cora-book.vercel.app" || got[1] != "https://app.example.com" {
		t.Fatalf("%v", got)
	}
}

func TestParseCookieSameSite(t *testing.T) {
	t.Setenv("COOKIE_SAME_SITE", "none")
	if parseCookieSameSite() != http.SameSiteNoneMode {
		t.Fatal("expected none")
	}
}