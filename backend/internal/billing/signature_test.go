package billing

import "testing"

func TestVerifyNotificationSignature(t *testing.T) {
	serverKey := "SB-Mid-server-test"
	orderID := "QB-123"
	statusCode := "200"
	grossAmount := "99000.00"
	payload := orderID + statusCode + grossAmount + serverKey
	sig := hashSHA512Hex(payload)
	if !VerifyNotificationSignature(orderID, statusCode, grossAmount, serverKey, sig) {
		t.Fatal("expected valid signature")
	}
	if VerifyNotificationSignature(orderID, statusCode, grossAmount, serverKey, "bad") {
		t.Fatal("expected invalid signature")
	}
}