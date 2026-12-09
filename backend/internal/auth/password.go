package auth

import (
	"crypto/rand"
	"encoding/base64"

	"golang.org/x/crypto/bcrypt"
)

const tempPasswordLen = 16

// NewTemporaryPassword generates a random password for one-time email delivery.
func NewTemporaryPassword() (string, error) {
	b := make([]byte, tempPasswordLen)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	// URL-safe base64, trimmed to ~16 chars, no confusing chars in body
	s := base64.RawURLEncoding.EncodeToString(b)
	if len(s) > tempPasswordLen {
		s = s[:tempPasswordLen]
	}
	return s, nil
}

func HashPassword(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	return string(b), err
}

func CheckPassword(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}