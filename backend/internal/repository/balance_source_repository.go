package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *Repository) GetBalanceSource(ctx context.Context, branchID, id string) (model.BalanceSource, error) {
	var b model.BalanceSource
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, name, kind::text, COALESCE(provider, '')
		FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(&b.ID, &b.Name, &b.Kind, &b.Provider)
	if errors.Is(err, pgx.ErrNoRows) {
		return b, ErrNotFound
	}
	return b, err
}

func (r *Repository) CreateBalanceSource(ctx context.Context, branchID, name, kind, provider string) (model.BalanceSource, error) {
	var b model.BalanceSource
	err := r.pool.QueryRow(ctx, `
		INSERT INTO balance_sources (name, kind, provider, branch_id)
		VALUES ($1, $2::channel_kind, NULLIF($3, ''), $4::uuid)
		RETURNING id::text, name, kind::text, COALESCE(provider, '')
	`, name, kind, provider, branchID).Scan(&b.ID, &b.Name, &b.Kind, &b.Provider)
	return b, err
}

func (r *Repository) UpdateBalanceSource(ctx context.Context, branchID, id, name, provider string) (model.BalanceSource, error) {
	var b model.BalanceSource
	err := r.pool.QueryRow(ctx, `
		UPDATE balance_sources
		SET name = $3, provider = NULLIF($4, '')
		WHERE id = $1 AND branch_id = $2::uuid
		RETURNING id::text, name, kind::text, COALESCE(provider, '')
	`, id, branchID, name, provider).Scan(&b.ID, &b.Name, &b.Kind, &b.Provider)
	if errors.Is(err, pgx.ErrNoRows) {
		return b, ErrNotFound
	}
	return b, err
}

func (r *Repository) DeleteBalanceSource(ctx context.Context, branchID, id string) error {
	tag, err := r.pool.Exec(ctx, `
		DELETE FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) BalanceSourceHasTransactions(ctx context.Context, branchID, id string) (bool, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM transactions
		WHERE balance_source_id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(&n)
	return n > 0, err
}

func (r *Repository) BalanceSourceReferencedByInventory(ctx context.Context, id string) (bool, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM voucher_sales
		WHERE ppob_source_id = $1 OR cash_source_id = $1
	`, id).Scan(&n)
	return n > 0, err
}