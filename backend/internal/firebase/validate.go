package firebase

import (
	"encoding/json"
	"fmt"
	"strings"
)

type serviceAccountJSON struct {
	Type        string `json:"type"`
	ProjectID   string `json:"project_id"`
	PrivateKey  string `json:"private_key"`
	ClientEmail string `json:"client_email"`
}

// ValidateServiceAccountJSON memastikan file service account Firebase valid.
func ValidateServiceAccountJSON(raw string, expectProjectID string) error {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return fmt.Errorf("file service account kosong")
	}
	var sa serviceAccountJSON
	if err := json.Unmarshal([]byte(raw), &sa); err != nil {
		return fmt.Errorf("format JSON service account tidak valid")
	}
	if sa.Type != "service_account" {
		return fmt.Errorf("tipe service account harus service_account")
	}
	if strings.TrimSpace(sa.ProjectID) == "" {
		return fmt.Errorf("project_id wajib di service account")
	}
	if strings.TrimSpace(sa.PrivateKey) == "" {
		return fmt.Errorf("private_key wajib di service account")
	}
	if strings.TrimSpace(sa.ClientEmail) == "" {
		return fmt.Errorf("client_email wajib di service account")
	}
	expectProjectID = strings.TrimSpace(expectProjectID)
	if expectProjectID != "" && sa.ProjectID != expectProjectID {
		return fmt.Errorf("project_id service account tidak cocok dengan Project ID Firebase")
	}
	return nil
}