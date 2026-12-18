package billing

import "strings"

// PaymentReady reports whether Snap checkout can run (server + client keys present).
func PaymentReady(serverKey, clientKey string) bool {
	return strings.TrimSpace(serverKey) != "" && strings.TrimSpace(clientKey) != ""
}