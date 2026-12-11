package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type rowQuerier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

func outflowTotal(amount, fee decimal.Decimal) decimal.Decimal {
	return amount.Add(fee)
}

func productTypeSkipsBalanceGuard(productType string) bool {
	return productType == model.ProductTypePenyesuaian || productType == model.ProductTypeSaldoAwal
}

func (r *Repository) currentBalanceQueryRow(ctx context.Context, q rowQuerier, branchID, sourceID string) (decimal.Decimal, string, error) {
	var bal decimal.Decimal
	var name string
	err := q.QueryRow(ctx, `
		SELECT bs.name,
			bs.opening_balance + `+balanceDeltaSQL+`
		FROM balance_sources bs
		LEFT JOIN transactions t ON `+balanceDeltaJoin+`
		WHERE bs.id = $1 AND bs.branch_id = $2::uuid
		GROUP BY bs.id, bs.name, bs.opening_balance
	`, sourceID, branchID).Scan(&name, &bal)
	if err != nil {
		return bal, name, err
	}
	return bal, name, nil
}

func (r *Repository) lockBalanceSourceTx(ctx context.Context, tx pgx.Tx, branchID, sourceID string) error {
	var id string
	err := tx.QueryRow(ctx, `
		SELECT id::text FROM balance_sources
		WHERE id = $1 AND branch_id = $2::uuid
		FOR UPDATE
	`, sourceID, branchID).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (r *Repository) ensureSufficientBalance(ctx context.Context, q rowQuerier, branchID, sourceID string, need decimal.Decimal) error {
	if need.LessThanOrEqual(decimal.Zero) {
		return nil
	}
	bal, name, err := r.currentBalanceQueryRow(ctx, q, branchID, sourceID)
	if err != nil {
		return err
	}
	if bal.LessThan(need) {
		label := name
		if label == "" {
			label = "akun"
		}
		return fmt.Errorf("Saldo tidak cukup di %s. Sisa: %s", label, formatIDR(bal))
	}
	return nil
}

func formatIDR(d decimal.Decimal) string {
	return "Rp " + d.StringFixedBank(0)
}