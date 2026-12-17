package service

import (
	"context"
	"fmt"

	"github.com/qora-book/qora-book/backend/internal/auth"
)

func organizationFromContext(ctx context.Context) (string, error) {
	u, ok := auth.UserFromContext(ctx)
	if !ok || u.OrganizationID == "" {
		return "", fmt.Errorf("sesi tidak valid")
	}
	return u.OrganizationID, nil
}