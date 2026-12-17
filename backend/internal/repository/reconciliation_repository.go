package repository

import (
	"context"
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) ListReconciliationOverview(ctx context.Context, asOf time.Time, organizationID string) ([]model.ReconciliationOverviewRow, error) {
	rows, err := r.pool.Query(ctx, `
		WITH per_source AS (
			SELECT bs.branch_id,
				bs.opening_balance + `+balanceDeltaSQL+` AS computed,
				rs.stated_balance
			FROM balance_sources bs
			LEFT JOIN transactions t ON `+balanceDeltaJoin+`
			LEFT JOIN reconciliation_stated rs
				ON rs.branch_id = bs.branch_id
				AND rs.balance_source_id = bs.id
				AND rs.as_of_date = $1::date
			GROUP BY bs.branch_id, bs.id, bs.opening_balance, rs.stated_balance
		)
		SELECT b.id::text, b.name,
			COUNT(*) FILTER (WHERE ps.computed < 0)::int,
			COUNT(*) FILTER (
				WHERE ps.stated_balance IS NOT NULL AND ps.stated_balance <> ps.computed
			)::int
		FROM branches b
		JOIN per_source ps ON ps.branch_id = b.id
		WHERE b.organization_id = $2::uuid
		GROUP BY b.id, b.name
		ORDER BY b.name
	`, asOf, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ReconciliationOverviewRow
	for rows.Next() {
		var row model.ReconciliationOverviewRow
		if err := rows.Scan(&row.BranchID, &row.BranchName, &row.NegativeCount, &row.VarianceCount); err != nil {
			return nil, err
		}
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *Repository) ListReconciliationBranch(ctx context.Context, branchID string, asOf time.Time) ([]model.ReconciliationAccountRow, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT bs.id::text, bs.name, bs.kind::text,
			bs.opening_balance + `+balanceDeltaSQL+` AS computed,
			rs.stated_balance,
			COALESCE(rs.note, '')
		FROM balance_sources bs
		LEFT JOIN transactions t ON `+balanceDeltaJoin+`
		LEFT JOIN reconciliation_stated rs
			ON rs.branch_id = bs.branch_id
			AND rs.balance_source_id = bs.id
				AND rs.as_of_date = $2::date
		WHERE bs.branch_id = $1::uuid
		GROUP BY bs.id, bs.name, bs.kind, bs.opening_balance, rs.stated_balance, rs.note
		ORDER BY bs.name
	`, branchID, asOf)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ReconciliationAccountRow
	for rows.Next() {
		var row model.ReconciliationAccountRow
		var stated *decimal.Decimal
		var computed decimal.Decimal
		if err := rows.Scan(&row.BalanceSourceID, &row.Name, &row.Kind, &computed, &stated, &row.Note); err != nil {
			return nil, err
		}
		row.ComputedBalance = computed
		row.IsNegative = computed.IsNegative()
		if stated != nil {
			row.StatedBalance = stated
			v := stated.Sub(computed)
			row.Variance = &v
		}
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *Repository) UpsertReconciliationStated(
	ctx context.Context,
	branchID string,
	asOf time.Time,
	userID string,
	entries []model.ReconciliationStatedEntry,
) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	for _, e := range entries {
		ok, err := r.BalanceSourceExists(ctx, branchID, e.BalanceSourceID)
		if err != nil {
			return err
		}
		if !ok {
			return ErrNotFound
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO reconciliation_stated (
				branch_id, balance_source_id, as_of_date, stated_balance, note, updated_by_user_id
			) VALUES ($1::uuid, $2::uuid, $3::date, $4, $5, NULLIF($6, '')::uuid)
			ON CONFLICT (branch_id, balance_source_id, as_of_date)
			DO UPDATE SET
				stated_balance = EXCLUDED.stated_balance,
				note = EXCLUDED.note,
				updated_by_user_id = EXCLUDED.updated_by_user_id,
				updated_at = now()
		`, branchID, e.BalanceSourceID, asOf, e.StatedBalance, e.Note, userID)
		if err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}