package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	orgslug "github.com/qora-book/qora-book/backend/internal/organization"
)

type RegisterOrganizationInput struct {
	OrganizationName string
	BranchName       string
	OwnerName        string
	Email            string
	Phone            string
	PasswordHash     string
	Slug             string
}

func (r *AuthRepository) EnsureUniqueSlug(ctx context.Context, base string) (string, error) {
	slug := base
	for i := 0; i < 20; i++ {
		var exists bool
		err := r.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM organizations WHERE slug = $1)`, slug).Scan(&exists)
		if err != nil {
			return "", err
		}
		if !exists {
			return slug, nil
		}
		slug = fmt.Sprintf("%s-%d", base, i+2)
	}
	return "", fmt.Errorf("tidak bisa membuat kode usaha unik")
}

func (r *AuthRepository) RegisterOrganization(ctx context.Context, in RegisterOrganizationInput) (model.User, error) {
	base := in.Slug
	if base == "" {
		base = orgslug.SlugFromName(in.OrganizationName)
	}
	if strings.EqualFold(base, "qora-platform") {
		return model.User{}, fmt.Errorf("kode usaha tidak valid")
	}
	slug, err := r.EnsureUniqueSlug(ctx, base)
	if err != nil {
		return model.User{}, err
	}
	if strings.EqualFold(slug, "qora-platform") {
		return model.User{}, fmt.Errorf("kode usaha tidak valid")
	}
	branchName := in.BranchName
	if branchName == "" {
		branchName = "Pusat"
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.User{}, err
	}
	defer tx.Rollback(ctx)

	var orgID string
	err = tx.QueryRow(ctx, `
		INSERT INTO organizations (
			name, slug, plan_id,
			owner_name, contact_email, contact_phone
		)
		VALUES (
			$1, $2, (SELECT id FROM billing_plans WHERE code = 'free'),
			$3, $4, $5
		)
		RETURNING id::text
	`, in.OrganizationName, slug, in.OwnerName, in.Email, in.Phone).Scan(&orgID)
	if err != nil {
		return model.User{}, err
	}

	var branchID string
	err = tx.QueryRow(ctx, `
		INSERT INTO branches (name, organization_id) VALUES ($1, $2::uuid)
		RETURNING id::text
	`, branchName, orgID).Scan(&branchID)
	if err != nil {
		return model.User{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO balance_sources (name, kind, provider, branch_id) VALUES
			('Kas laci', 'cash', NULL, $1::uuid),
			('Saldo PPOB (Payzone)', 'ppob', 'payzone', $1::uuid),
			('Rekening / m-banking', 'bank', NULL, $1::uuid),
			('Lakupandai / agen', 'agent', 'lakupandai', $1::uuid)
	`, branchID); err != nil {
		return model.User{}, err
	}

	var userID string
	err = tx.QueryRow(ctx, `
		INSERT INTO users (name, email, phone, password_hash, role, branch_id, organization_id)
		VALUES ($1, $2, $3, $4, 'admin', $5::uuid, $6::uuid)
		RETURNING id::text
	`, in.OwnerName, in.Email, in.Phone, in.PasswordHash, branchID, orgID).Scan(&userID)
	if err != nil {
		return model.User{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO user_branches (user_id, branch_id) VALUES ($1, $2::uuid)
	`, userID, branchID); err != nil {
		return model.User{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO tenant_settings (organization_id, key, value) VALUES
			($1::uuid, 'email_otp_required', 'false'),
			($1::uuid, 'report_timezone', 'Asia/Jakarta')
	`, orgID); err != nil {
		return model.User{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.User{}, err
	}
	return r.GetUserByID(ctx, userID)
}

func (r *AuthRepository) GetOrganizationBySlug(ctx context.Context, slug string) (id, name string, err error) {
	err = r.pool.QueryRow(ctx, `
		SELECT id::text, name FROM organizations
		WHERE LOWER(slug) = LOWER($1) AND status = 'active'
	`, slug).Scan(&id, &name)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", "", ErrNotFound
	}
	return id, name, err
}

type InvitationRow struct {
	ID             string
	OrganizationID string
	OrgName        string
	OrgSlug        string
	Email          string
	Role           string
	BranchIDs      []string
	ExpiresAt      time.Time
	AcceptedAt     *time.Time
}

func (r *AuthRepository) CreateInvitation(ctx context.Context, orgID, email, role, tokenHash string, branchIDs []string, invitedBy string, expiresAt time.Time) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO organization_invitations (
			organization_id, email, role, token_hash, branch_ids, expires_at, invited_by_user_id
		) VALUES ($1::uuid, LOWER($2), $3::user_role, $4, $5::uuid[], $6, NULLIF($7, '')::uuid)
	`, orgID, email, role, tokenHash, branchIDs, expiresAt, invitedBy)
	return err
}

func (r *AuthRepository) GetInvitationByTokenHash(ctx context.Context, tokenHash string) (InvitationRow, error) {
	var inv InvitationRow
	var accepted *time.Time
	err := r.pool.QueryRow(ctx, `
		SELECT i.id::text, i.organization_id::text, o.name, o.slug, i.email, i.role::text,
			i.branch_ids, i.expires_at, i.accepted_at
		FROM organization_invitations i
		JOIN organizations o ON o.id = i.organization_id
		WHERE i.token_hash = $1
	`, tokenHash).Scan(
		&inv.ID, &inv.OrganizationID, &inv.OrgName, &inv.OrgSlug, &inv.Email, &inv.Role,
		&inv.BranchIDs, &inv.ExpiresAt, &accepted,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return inv, ErrNotFound
	}
	inv.AcceptedAt = accepted
	return inv, err
}

func (r *AuthRepository) AcceptInvitation(ctx context.Context, invitationID, name, phone, passwordHash string) (model.User, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.User{}, err
	}
	defer tx.Rollback(ctx)

	var inv InvitationRow
	var accepted *time.Time
	err = tx.QueryRow(ctx, `
		SELECT id::text, organization_id::text, email, role::text, branch_ids, expires_at, accepted_at
		FROM organization_invitations WHERE id = $1::uuid FOR UPDATE
	`, invitationID).Scan(&inv.ID, &inv.OrganizationID, &inv.Email, &inv.Role, &inv.BranchIDs, &inv.ExpiresAt, &accepted)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.User{}, ErrNotFound
	}
	if err != nil {
		return model.User{}, err
	}
	if accepted != nil {
		return model.User{}, fmt.Errorf("undangan sudah dipakai")
	}
	if time.Now().After(inv.ExpiresAt) {
		return model.User{}, fmt.Errorf("undangan kedaluwarsa")
	}
	if len(inv.BranchIDs) == 0 {
		return model.User{}, fmt.Errorf("undangan tidak valid")
	}
	primaryBranch := inv.BranchIDs[0]

	var userID string
	err = tx.QueryRow(ctx, `
		INSERT INTO users (name, email, phone, password_hash, role, branch_id, organization_id)
		VALUES ($1, LOWER($2), $3, $4, $5::user_role, $6::uuid, $7::uuid)
		RETURNING id::text
	`, name, inv.Email, phone, passwordHash, inv.Role, primaryBranch, inv.OrganizationID).Scan(&userID)
	if err != nil {
		return model.User{}, err
	}
	for _, bid := range inv.BranchIDs {
		if _, err := tx.Exec(ctx, `
			INSERT INTO user_branches (user_id, branch_id) VALUES ($1, $2::uuid) ON CONFLICT DO NOTHING
		`, userID, bid); err != nil {
			return model.User{}, err
		}
	}
	if _, err := tx.Exec(ctx, `
		UPDATE organization_invitations SET accepted_at = now() WHERE id = $1::uuid
	`, invitationID); err != nil {
		return model.User{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.User{}, err
	}
	return r.GetUserByID(ctx, userID)
}

func (r *AuthRepository) GetTenantSetting(ctx context.Context, orgID, key string) (string, error) {
	var v string
	err := r.pool.QueryRow(ctx, `
		SELECT value FROM tenant_settings WHERE organization_id = $1::uuid AND key = $2
	`, orgID, key).Scan(&v)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	return v, err
}

func (r *AuthRepository) SetTenantSetting(ctx context.Context, orgID, key, value string) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO tenant_settings (organization_id, key, value)
		VALUES ($1::uuid, $2, $3)
		ON CONFLICT (organization_id, key)
		DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`, orgID, key, value)
	return err
}