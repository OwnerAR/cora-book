package config

import (
	"os"
	"path/filepath"
	"strings"
)

func executableDir() string {
	exe, err := os.Executable()
	if err != nil {
		return ""
	}
	exe, err = filepath.EvalSymlinks(exe)
	if err != nil {
		return ""
	}
	return filepath.Dir(exe)
}

func migrationsDirValid(dir string) bool {
	if dir == "" {
		return false
	}
	entries, err := os.ReadDir(dir)
	if err != nil {
		return false
	}
	for _, e := range entries {
		if strings.HasSuffix(e.Name(), ".up.sql") {
			return true
		}
	}
	return false
}

func migrationsCandidates() []string {
	var out []string
	seen := make(map[string]struct{})
	add := func(p string) {
		if p == "" {
			return
		}
		p = filepath.Clean(p)
		if _, ok := seen[p]; ok {
			return
		}
		seen[p] = struct{}{}
		out = append(out, p)
	}

	if wd, err := os.Getwd(); err == nil {
		add(filepath.Join(wd, "migrations"))
		add(filepath.Join(wd, "..", "migrations"))
	}
	if dir := executableDir(); dir != "" {
		add(filepath.Join(dir, "migrations"))
		add(filepath.Join(dir, "..", "migrations"))
	}
	return out
}

// resolveMigrationsPath picks a folder that contains *.up.sql files.
// Explicit env wins when valid; otherwise first known layout (binary bundle or go run).
func resolveMigrationsPath(explicit string) string {
	if explicit != "" && migrationsDirValid(explicit) {
		return explicit
	}
	for _, c := range migrationsCandidates() {
		if migrationsDirValid(c) {
			return c
		}
	}
	if explicit != "" {
		return explicit
	}
	return filepath.Join("..", "migrations")
}