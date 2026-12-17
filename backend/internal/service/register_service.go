package service

import (
	"context"
	"fmt"
	"net/mail"
	"strings"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	orgslug "github.com/qora-book/qora-book/backend/internal/organization"
)

func (s *AuthService) Register(ctx context.Context, businessName, branchName, ownerName, email, phone, password string) (model.User, string, string, error) {
	if !s.cfg.PublicRegistrationEnabled {
		return model.User{}, "", "", fmt.Errorf("pendaftaran umum belum dibuka")
	}
	businessName = strings.TrimSpace(businessName)
	ownerName = strings.TrimSpace(ownerName)
	email = strings.TrimSpace(email)
	if businessName == "" || ownerName == "" || email == "" {
		return model.User{}, "", "", fmt.Errorf("nama usaha, nama Anda, dan email wajib diisi")
	}
	if _, err := mail.ParseAddress(email); err != nil {
		return model.User{}, "", "", fmt.Errorf("format email tidak valid")
	}
	if len(password) < 8 {
		return model.User{}, "", "", fmt.Errorf("password minimal 8 karakter")
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return model.User{}, "", "", err
	}
	u, err := s.authRepo.RegisterOrganization(ctx, repository.RegisterOrganizationInput{
		OrganizationName: businessName,
		BranchName:       strings.TrimSpace(branchName),
		OwnerName:        ownerName,
		Email:            email,
		Phone:            strings.TrimSpace(phone),
		PasswordHash:     hash,
		Slug:             orgslug.SlugFromName(businessName),
	})
	if err != nil {
		return model.User{}, "", "", mapRegisterErr(err)
	}
	raw, _, err := s.createSession(ctx, u.ID)
	return u, raw, "", err
}

func mapRegisterErr(err error) error {
	if err == nil {
		return nil
	}
	msg := err.Error()
	if strings.Contains(msg, "idx_users_org_email") || strings.Contains(msg, "users_email") {
		return fmt.Errorf("email sudah dipakai di usaha ini")
	}
	if strings.Contains(msg, "organizations_slug_key") || strings.Contains(msg, "slug") {
		return fmt.Errorf("nama usaha menghasilkan kode bentrok — coba nama lain")
	}
	return err
}

func (s *AuthService) PreviewInvitation(ctx context.Context, tokenRaw string) (model.InvitationPreview, error) {
	if tokenRaw == "" {
		return model.InvitationPreview{}, fmt.Errorf("undangan tidak valid")
	}
	inv, err := s.authRepo.GetInvitationByTokenHash(ctx, auth.HashToken(tokenRaw))
	if err != nil {
		return model.InvitationPreview{}, fmt.Errorf("undangan tidak ditemukan")
	}
	return model.InvitationPreview{
		Email:            inv.Email,
		OrganizationName: inv.OrgName,
		OrganizationSlug: inv.OrgSlug,
		Role:             inv.Role,
		Expired:          inv.ExpiresAt.Before(time.Now()),
		Accepted:         inv.AcceptedAt != nil,
	}, nil
}

func (s *AuthService) AcceptInvitation(ctx context.Context, tokenRaw, name, phone, password string) (string, string, error) {
	if tokenRaw == "" {
		return "", "", fmt.Errorf("undangan tidak valid")
	}
	name = strings.TrimSpace(name)
	if name == "" {
		return "", "", fmt.Errorf("nama wajib diisi")
	}
	if len(password) < 8 {
		return "", "", fmt.Errorf("password minimal 8 karakter")
	}
	inv, err := s.authRepo.GetInvitationByTokenHash(ctx, auth.HashToken(tokenRaw))
	if err != nil {
		return "", "", fmt.Errorf("undangan tidak ditemukan")
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return "", "", err
	}
	u, err := s.authRepo.AcceptInvitation(ctx, inv.ID, name, strings.TrimSpace(phone), hash)
	if err != nil {
		return "", "", err
	}
	raw, _, err := s.createSession(ctx, u.ID)
	return raw, "", err
}

func (s *AdminService) CreateInvitation(ctx context.Context, email, role string, branchIDs []string) (string, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return "", err
	}
	u, ok := auth.UserFromContext(ctx)
	if !ok {
		return "", fmt.Errorf("sesi tidak valid")
	}
	email = strings.TrimSpace(email)
	if email == "" || len(branchIDs) == 0 {
		return "", fmt.Errorf("email dan minimal satu cabang wajib")
	}
	if role == "" {
		role = "operator"
	}
	if role != "admin" && role != "operator" {
		return "", fmt.Errorf("role tidak valid")
	}
	if s.billingSvc != nil {
		if err := s.billingSvc.AssertCanAddUser(ctx, orgID); err != nil {
			return "", err
		}
	}
	for _, bid := range branchIDs {
		ok, err := s.authRepo.BranchInOrganization(ctx, orgID, bid)
		if err != nil || !ok {
			return "", fmt.Errorf("cabang tidak valid untuk usaha ini")
		}
	}
	raw, _, err := auth.NewInvitationToken()
	if err != nil {
		return "", err
	}
	expires := time.Now().Add(7 * 24 * time.Hour)
	if err := s.authRepo.CreateInvitation(ctx, orgID, email, role, auth.HashToken(raw), branchIDs, u.ID, expires); err != nil {
		return "", err
	}
	return raw, nil
}