package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *AuthRepository) GetOrganizationProfile(ctx context.Context, orgID string) (model.OrganizationProfile, error) {
	var p model.OrganizationProfile
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, name, slug,
			owner_name, address, contact_email, contact_phone, business_type, description
		FROM organizations WHERE id = $1::uuid
	`, orgID).Scan(
		&p.ID, &p.Name, &p.Slug,
		&p.OwnerName, &p.Address, &p.ContactEmail, &p.ContactPhone, &p.BusinessType, &p.Description,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return p, ErrNotFound
	}
	return p, err
}

func (r *AuthRepository) UpdateOrganizationName(ctx context.Context, orgID, name string) error {
	_, err := r.pool.Exec(ctx, `UPDATE organizations SET name = $2 WHERE id = $1::uuid`, orgID, name)
	return err
}

func (r *AuthRepository) UpdateOrganizationProfile(ctx context.Context, orgID string, in model.PatchOrganizationProfileInput) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE organizations SET
			name = $2,
			owner_name = $3,
			address = $4,
			contact_email = $5,
			contact_phone = $6,
			business_type = $7,
			description = $8
		WHERE id = $1::uuid
	`, orgID, in.Name, in.OwnerName, in.Address, in.ContactEmail, in.ContactPhone, in.BusinessType, in.Description)
	return err
}

func (r *AuthRepository) CountSuperAdmins(ctx context.Context) (int, error) {
	var n int
	err := r.pool.QueryRow(ctx, `SELECT COUNT(*)::int FROM users WHERE role = 'super_admin'`).Scan(&n)
	return n, err
}

func (r *AuthRepository) PlatformBranchID(ctx context.Context, platformSlug string) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `
		SELECT b.id::text FROM branches b
		JOIN organizations o ON o.id = b.organization_id
		WHERE o.slug = $1
		ORDER BY b.created_at
		LIMIT 1
	`, platformSlug).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	return id, err
}

func (r *AuthRepository) CreateSuperAdmin(ctx context.Context, platformSlug, name, email, phone, passwordHash string) (model.User, error) {
	branchID, err := r.PlatformBranchID(ctx, platformSlug)
	if err != nil {
		return model.User{}, err
	}
	var orgID string
	if err := r.pool.QueryRow(ctx, `SELECT id::text FROM organizations WHERE slug = $1`, platformSlug).Scan(&orgID); err != nil {
		return model.User{}, err
	}
	var u model.User
	err = r.pool.QueryRow(ctx, `
		INSERT INTO users (name, email, phone, password_hash, role, branch_id, organization_id)
		VALUES ($1, LOWER($2), $3, $4, 'super_admin', $5::uuid, $6::uuid)
		RETURNING id::text
	`, name, email, phone, passwordHash, branchID, orgID).Scan(&u.ID)
	if err != nil {
		return model.User{}, err
	}
	return r.GetUserByID(ctx, u.ID)
}

func (r *AuthRepository) ListOrganizations(ctx context.Context) ([]model.OrganizationSummary, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT o.id::text, o.name, o.slug, o.status::text, p.code, p.name,
			o.plan_expires_at, o.billing_status::text, o.created_at,
			(SELECT COUNT(*)::int FROM branches b WHERE b.organization_id = o.id),
			(SELECT COUNT(*)::int FROM users u WHERE u.organization_id = o.id AND u.role <> 'super_admin')
		FROM organizations o
		JOIN billing_plans p ON p.id = o.plan_id
		WHERE o.slug <> 'qora-platform'
		ORDER BY o.created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.OrganizationSummary
	for rows.Next() {
		var o model.OrganizationSummary
		var exp *time.Time
		if err := rows.Scan(&o.ID, &o.Name, &o.Slug, &o.Status, &o.PlanCode, &o.PlanName,
			&exp, &o.BillingStatus, &o.CreatedAt, &o.BranchCount, &o.UserCount); err != nil {
			return nil, err
		}
		o.PlanExpiresAt = exp
		out = append(out, o)
	}
	return out, rows.Err()
}

func (r *AuthRepository) PatchOrganization(ctx context.Context, id string, in model.PatchOrganizationInput) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if in.Status != nil {
		if _, err := tx.Exec(ctx, `UPDATE organizations SET status = $2::organization_status WHERE id = $1::uuid`, id, *in.Status); err != nil {
			return err
		}
	}
	if in.PlanID != nil {
		if _, err := tx.Exec(ctx, `UPDATE organizations SET plan_id = $2::uuid WHERE id = $1::uuid`, id, *in.PlanID); err != nil {
			return err
		}
	}
	if in.ClearPlanExpiresAt != nil && *in.ClearPlanExpiresAt {
		if _, err := tx.Exec(ctx, `UPDATE organizations SET plan_expires_at = NULL WHERE id = $1::uuid`, id); err != nil {
			return err
		}
	} else if in.PlanExpiresAt != nil {
		if _, err := tx.Exec(ctx, `UPDATE organizations SET plan_expires_at = $2 WHERE id = $1::uuid`, id, *in.PlanExpiresAt); err != nil {
			return err
		}
	}
	if in.BillingStatus != nil {
		if _, err := tx.Exec(ctx, `UPDATE organizations SET billing_status = $2::billing_status WHERE id = $1::uuid`, id, *in.BillingStatus); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (r *AuthRepository) CountOrgBranches(ctx context.Context, orgID string) (int, error) {
	var n int
	err := r.pool.QueryRow(ctx, `SELECT COUNT(*)::int FROM branches WHERE organization_id = $1::uuid`, orgID).Scan(&n)
	return n, err
}

func (r *AuthRepository) CountOrgUsers(ctx context.Context, orgID string) (int, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*)::int FROM users
		WHERE organization_id = $1::uuid AND role <> 'super_admin' AND is_active = true
	`, orgID).Scan(&n)
	return n, err
}

func (r *AuthRepository) OrgBillingSnapshot(ctx context.Context, orgID string) (planCode, planName, billingStatus string, expiresAt *time.Time, maxBranches, maxUsers int, err error) {
	err = r.pool.QueryRow(ctx, `
		SELECT p.code, p.name, o.billing_status::text, o.plan_expires_at, p.max_branches, p.max_users
		FROM organizations o
		JOIN billing_plans p ON p.id = o.plan_id
		WHERE o.id = $1::uuid
	`, orgID).Scan(&planCode, &planName, &billingStatus, &expiresAt, &maxBranches, &maxUsers)
	return
}