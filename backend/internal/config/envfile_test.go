package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestReadDotEnvFile(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, ".env")
	if err := os.WriteFile(path, []byte("DATABASE_URL=postgres://localhost:54928/db\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv("DATABASE_URL", "")
	if err := readDotEnvFile(path); err != nil {
		t.Fatal(err)
	}
	if got := os.Getenv("DATABASE_URL"); got != "postgres://localhost:54928/db" {
		t.Fatalf("got %q", got)
	}
}

func TestReadDotEnvDoesNotOverride(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, ".env")
	if err := os.WriteFile(path, []byte("PORT=9999\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv("PORT", "8080")
	if err := readDotEnvFile(path); err != nil {
		t.Fatal(err)
	}
	if got := os.Getenv("PORT"); got != "8080" {
		t.Fatalf("expected existing env kept, got %q", got)
	}
}