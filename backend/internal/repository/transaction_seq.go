package repository

import (
	"context"

	"github.com/jackc/pgx/v5"
)

func (r *Repository) allocateTxnSeqTx(ctx context.Context, tx pgx.Tx, branchID string) (int64, error) {
	var seq int64
	err := tx.QueryRow(ctx, `
		INSERT INTO branch_transaction_counters (branch_id, next_seq)
		VALUES ($1::uuid, 1)
		ON CONFLICT (branch_id) DO UPDATE
		SET next_seq = branch_transaction_counters.next_seq + 1
		RETURNING branch_transaction_counters.next_seq
	`, branchID).Scan(&seq)
	return seq, err
}