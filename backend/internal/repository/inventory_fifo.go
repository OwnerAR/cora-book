package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/shopspring/decimal"
)

type fifoBatchRow struct {
	id           string
	qtyRemaining int
	unitCost     decimal.Decimal
}

func computeFifoTotalCost(rows []fifoBatchRow, qty int) (decimal.Decimal, error) {
	if qty <= 0 {
		return decimal.Zero, fmt.Errorf("jumlah tidak valid")
	}
	need := qty
	total := decimal.Zero
	for _, row := range rows {
		if need == 0 {
			break
		}
		if row.qtyRemaining <= 0 {
			continue
		}
		take := row.qtyRemaining
		if take > need {
			take = need
		}
		total = total.Add(row.unitCost.Mul(decimal.NewFromInt(int64(take))))
		need -= take
	}
	if need > 0 {
		return decimal.Zero, fmt.Errorf("stok tidak mencukupi")
	}
	return total, nil
}

// ConsumeStockFIFOTx reduces oldest batches first and returns total HPP for qty units.
func (r *Repository) ConsumeStockFIFOTx(ctx context.Context, tx pgx.Tx, variantID, branchID string, qty int) (decimal.Decimal, error) {
	rows, err := tx.Query(ctx, `
		SELECT id::text, qty_remaining, unit_cost
		FROM stock_batches
		WHERE variant_id = $1 AND branch_id = $2 AND qty_remaining > 0
		ORDER BY received_at ASC, id ASC
		FOR UPDATE
	`, variantID, branchID)
	if err != nil {
		return decimal.Zero, err
	}
	defer rows.Close()

	var batchRows []fifoBatchRow
	for rows.Next() {
		var row fifoBatchRow
		if err := rows.Scan(&row.id, &row.qtyRemaining, &row.unitCost); err != nil {
			return decimal.Zero, err
		}
		batchRows = append(batchRows, row)
	}
	if err := rows.Err(); err != nil {
		return decimal.Zero, err
	}

	total, err := computeFifoTotalCost(batchRows, qty)
	if err != nil {
		return decimal.Zero, err
	}

	need := qty
	for _, row := range batchRows {
		if need == 0 {
			break
		}
		if row.qtyRemaining <= 0 {
			continue
		}
		take := row.qtyRemaining
		if take > need {
			take = need
		}
		newRem := row.qtyRemaining - take
		_, err := tx.Exec(ctx, `
			UPDATE stock_batches SET qty_remaining = $2 WHERE id = $1
		`, row.id, newRem)
		if err != nil {
			return decimal.Zero, err
		}
		need -= take
	}

	return total, nil
}

func (r *Repository) insertStockBatchTx(ctx context.Context, tx pgx.Tx, variantID, branchID string, qty int, unitCost decimal.Decimal, note string) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO stock_batches (variant_id, branch_id, qty_remaining, unit_cost, note)
		VALUES ($1, $2, $3, $4, COALESCE(NULLIF($5, ''), ''))
	`, variantID, branchID, qty, unitCost, note)
	return err
}