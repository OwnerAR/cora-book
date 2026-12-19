package firebase

import "testing"

func TestValidateServiceAccountJSON(t *testing.T) {
	valid := `{
		"type": "service_account",
		"project_id": "qora-demo",
		"private_key": "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n",
		"client_email": "firebase-adminsdk@test.qora-demo.iam.gserviceaccount.com"
	}`
	if err := ValidateServiceAccountJSON(valid, "qora-demo"); err != nil {
		t.Fatalf("expected valid: %v", err)
	}
	if err := ValidateServiceAccountJSON(valid, "other"); err == nil {
		t.Fatal("expected project mismatch error")
	}
	if err := ValidateServiceAccountJSON(`{"type":"user"}`, ""); err == nil {
		t.Fatal("expected type error")
	}
}