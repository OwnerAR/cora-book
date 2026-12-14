package repository

import (
	"context"

	"github.com/google/uuid"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) CreateSplitInflowTransaction(
	ctx context.Context,
	branchID, modalSourceID, inflowSourceID string,
	productType string,
	buyAmount, fee decimal.Decimal,
	externalRef, note string,
) (model.Transaction, error) {
	groupID := uuid.New().String()
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	defer tx.Rollback(ctx)

	gid := groupID
	base := model.CreateTransactionInput{
		BranchID: branchID, ProductType: productType,
		ExternalRef: externalRef, Note: note, SourceMenu: model.SourceMenuCatat,
	}
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID: base.BranchID, BalanceSourceID: modalSourceID,
		Direction: "out", ProductType: base.ProductType,
		Amount: buyAmount, Fee: decimal.Zero,
		ExternalRef: base.ExternalRef, Note: base.Note, SourceMenu: base.SourceMenu,
	}, &gid); err != nil {
		return model.Transaction{}, err
	}
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID: base.BranchID, BalanceSourceID: inflowSourceID,
		Direction: "in", ProductType: base.ProductType,
		Amount: buyAmount, Fee: fee,
		ExternalRef: base.ExternalRef, Note: base.Note, SourceMenu: base.SourceMenu,
	}, &gid); err != nil {
		return model.Transaction{}, err
	}

	var t model.Transaction
	var sourceName string
	err = tx.QueryRow(ctx, `
		SELECT id::text, txn_seq, balance_source_id::text, direction::text, product_type,
			amount, fee, COALESCE(external_ref, ''), COALESCE(note, ''), created_at,
			COALESCE(source_menu, '')
		FROM transactions
		WHERE sale_group_id = $1::uuid AND direction = 'in'
		ORDER BY created_at DESC LIMIT 1
	`, groupID).Scan(
		&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.Direction, &t.ProductType,
		&t.Amount, &t.Fee, &t.ExternalRef, &t.Note, &t.CreatedAt, &t.SourceMenu,
	)
	if err != nil {
		return model.Transaction{}, err
	}
	_ = tx.QueryRow(ctx, `
		SELECT name FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, inflowSourceID, branchID).Scan(&sourceName)
	t.BalanceSource = sourceName

	if err := tx.Commit(ctx); err != nil {
		return model.Transaction{}, err
	}
	r.emitTransaction(branchID, "created")
	return t, nil
}