package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/reportdate"
)

func (r *Repository) GetAppSetting(ctx context.Context, key string) (string, error) {
	var v string
	err := r.pool.QueryRow(ctx, `SELECT value FROM app_settings WHERE key = $1`, key).Scan(&v)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	}
	return v, err
}

func (r *Repository) SetAppSetting(ctx context.Context, key, value string) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`, key, value)
	return err
}

func (r *Repository) GetReportTimezone(ctx context.Context, organizationID string) (string, error) {
	if organizationID != "" {
		var v string
		err := r.pool.QueryRow(ctx, `
			SELECT value FROM tenant_settings
			WHERE organization_id = $1::uuid AND key = 'report_timezone'
		`, organizationID).Scan(&v)
		if err == nil && v != "" {
			return v, nil
		}
	}
	v, err := r.GetAppSetting(ctx, "report_timezone")
	if err != nil {
		return "", err
	}
	if v == "" {
		return reportdate.DefaultTimezone, nil
	}
	return v, nil
}

func (r *Repository) OrganizationIDForBranch(ctx context.Context, branchID string) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `SELECT organization_id::text FROM branches WHERE id = $1::uuid`, branchID).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	return id, err
}

func (r *Repository) SetTenantReportTimezone(ctx context.Context, organizationID, tz string) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO tenant_settings (organization_id, key, value)
		VALUES ($1::uuid, 'report_timezone', $2)
		ON CONFLICT (organization_id, key)
		DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`, organizationID, tz)
	return err
}