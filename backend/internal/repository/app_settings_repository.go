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

func (r *Repository) GetReportTimezone(ctx context.Context) (string, error) {
	v, err := r.GetAppSetting(ctx, "report_timezone")
	if err != nil {
		return "", err
	}
	if v == "" {
		return reportdate.DefaultTimezone, nil
	}
	return v, nil
}