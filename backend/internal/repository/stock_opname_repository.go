package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *Repository) ListStockOpnameOverview(ctx context.Context, asOf time.Time, organizationID string) ([]model.StockOpnameOverviewRow, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT b.id::text, b.name,
			COUNT(*) FILTER (
				WHERE sos.stated_qty IS NOT NULL AND sos.stated_qty <> sl.qty
			)::int
		FROM branches b
		JOIN stock_levels sl ON sl.branch_id = b.id
		LEFT JOIN stock_opname_stated sos
			ON sos.branch_id = sl.branch_id
			AND sos.variant_id = sl.variant_id
			AND sos.as_of_date = $1::date
		WHERE b.organization_id = $2::uuid
		GROUP BY b.id, b.name
		ORDER BY b.name
	`, asOf, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.StockOpnameOverviewRow
	for rows.Next() {
		var row model.StockOpnameOverviewRow
		if err := rows.Scan(&row.BranchID, &row.BranchName, &row.VarianceCount); err != nil {
			return nil, err
		}
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *Repository) ListStockOpnameBranch(ctx context.Context, branchID string, asOf time.Time) ([]model.StockOpnameRow, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT sl.variant_id::text, pv.name, sl.qty,
			sos.stated_qty,
			COALESCE(sos.note, '')
		FROM stock_levels sl
		JOIN product_variants pv ON pv.id = sl.variant_id
		LEFT JOIN stock_opname_stated sos
			ON sos.branch_id = sl.branch_id
			AND sos.variant_id = sl.variant_id
			AND sos.as_of_date = $2::date
		WHERE sl.branch_id = $1::uuid
		ORDER BY pv.name
	`, branchID, asOf)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.StockOpnameRow
	for rows.Next() {
		var row model.StockOpnameRow
		var stated *int
		if err := rows.Scan(&row.VariantID, &row.VariantName, &row.ComputedQty, &stated, &row.Note); err != nil {
			return nil, err
		}
		if stated != nil {
			row.StatedQty = stated
			v := *stated - row.ComputedQty
			row.Variance = &v
		}
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *Repository) StockVariantInBranch(ctx context.Context, branchID, variantID string) (bool, error) {
	var one int
	err := r.pool.QueryRow(ctx, `
		SELECT 1 FROM stock_levels
		WHERE branch_id = $1::uuid AND variant_id = $2::uuid
	`, branchID, variantID).Scan(&one)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}

func (r *Repository) UpsertStockOpnameStated(
	ctx context.Context,
	branchID string,
	asOf time.Time,
	userID string,
	entries []model.StockOpnameStatedEntry,
) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	for _, e := range entries {
		ok, err := r.StockVariantInBranch(ctx, branchID, e.VariantID)
		if err != nil {
			return err
		}
		if !ok {
			return ErrNotFound
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_opname_stated (
				branch_id, variant_id, as_of_date, stated_qty, note, updated_by_user_id
			) VALUES ($1::uuid, $2::uuid, $3::date, $4, $5, NULLIF($6, '')::uuid)
			ON CONFLICT (branch_id, variant_id, as_of_date)
			DO UPDATE SET
				stated_qty = EXCLUDED.stated_qty,
				note = EXCLUDED.note,
				updated_by_user_id = EXCLUDED.updated_by_user_id,
				updated_at = now()
		`, branchID, e.VariantID, asOf, e.StatedQty, e.Note, userID)
		if err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}