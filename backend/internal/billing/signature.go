package billing

import (
	"crypto/sha512"
	"encoding/hex"
)

func hashSHA512Hex(s string) string {
	sum := sha512.Sum512([]byte(s))
	return hex.EncodeToString(sum[:])
}