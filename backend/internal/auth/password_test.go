package auth

import "testing"

func TestNewTemporaryPassword(t *testing.T) {
	p, err := NewTemporaryPassword()
	if err != nil {
		t.Fatal(err)
	}
	if len(p) < 12 {
		t.Fatalf("password too short: %d", len(p))
	}
	p2, _ := NewTemporaryPassword()
	if p == p2 {
		t.Fatal("expected different passwords")
	}
}