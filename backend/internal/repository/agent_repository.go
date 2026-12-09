package repository

import (
	"context"

	"github.com/google/uuid"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) LakupandaiTransfer(ctx context.Context, branchID, bankSourceID, lakupandaiSourceID string,
	amount, commission decimal.Decimal, externalRef, note string) error {

	groupID := uuid.New().String()
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	gid := groupID
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: bankSourceID,
		Direction:       "in",
		ProductType:     "transfer",
		Amount:          amount,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            note,
	}, &gid); err != nil {
		return err
	}
	if commission.IsPositive() {
		if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
			BranchID:        branchID,
			BalanceSourceID: lakupandaiSourceID,
			Direction:       "in",
			ProductType:     "transfer",
			Amount:          commission,
			Fee:             decimal.Zero,
			ExternalRef:     externalRef,
			Note:            note,
		}, &gid); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}