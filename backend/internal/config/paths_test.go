package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestResolveMigrationsPathPrefersCwdMigrations(t *testing.T) {
	root := t.TempDir()
	mig := filepath.Join(root, "migrations")
	if err := os.Mkdir(mig, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(mig, "000001_init.up.sql"), []byte("--"), 0o600); err != nil {
		t.Fatal(err)
	}
	wd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chdir(wd) })

	got := resolveMigrationsPath("../migrations")
	want := filepath.Join(root, "migrations")
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}