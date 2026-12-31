package repository

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/google/uuid"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

const lakupandaiAdminFeeNote = "Biaya admin outlet"

func (r *Repository) lakupandaiAdminFeeTx(ctx context.Context, tx pgx.Tx, branchID, cashSourceID string,
	adminFee decimal.Decimal, groupID *string, externalRef string) error {
	if !adminFee.IsPositive() {
		return nil
	}
	return r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     "cash_withdrawal",
		Amount:          adminFee,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            lakupandaiAdminFeeNote,
		SourceMenu:      model.SourceMenuLakupandai,
	}, groupID)
}

func (r *Repository) LakupandaiTarikTunai(ctx context.Context, branchID, lakupandaiSourceID, adminCashSourceID, commissionSourceID string,
	amount, fee, adminFee decimal.Decimal, externalRef, note string) (model.Transaction, error) {

	groupID := uuid.New().String()
	dbTx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	defer dbTx.Rollback(ctx)

	gid := groupID
	agentTxID, err := r.insertTransactionTxReturningID(ctx, dbTx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: lakupandaiSourceID,
		Direction:       "in",
		ProductType:     "cash_withdrawal",
		Amount:          amount,
		Fee:             decimal.Zero, // Fee handled separately in commission account
		ExternalRef:     externalRef,
		Note:            note,
		SourceMenu:      model.SourceMenuLakupandai,
	}, &gid)
	if err != nil {
		return model.Transaction{}, err
	}

	// Pengeluaran uang tunai dari kas laci ke pelanggan
	if err := r.insertTransactionTx(ctx, dbTx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: adminCashSourceID,
		Direction:       "out",
		ProductType:     "cash_withdrawal",
		Amount:          amount,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            "Penyerahan uang tunai",
		SourceMenu:      model.SourceMenuLakupandai,
	}, &gid); err != nil {
		return model.Transaction{}, err
	}

	// Record commission
	if fee.IsPositive() {
		if err := r.insertTransactionTx(ctx, dbTx, model.CreateTransactionInput{
			BranchID:        branchID,
			BalanceSourceID: commissionSourceID,
			Direction:       "in",
			ProductType:     "cash_withdrawal",
			Amount:          fee,
			Fee:             decimal.Zero,
			ExternalRef:     externalRef,
			Note:            "Komisi tarik tunai",
			SourceMenu:      model.SourceMenuLakupandai,
		}, &gid); err != nil {
			return model.Transaction{}, err
		}
	}

	if err := r.lakupandaiAdminFeeTx(ctx, dbTx, branchID, adminCashSourceID, adminFee, &gid, externalRef); err != nil {
		return model.Transaction{}, err
	}
	if err := dbTx.Commit(ctx); err != nil {
		return model.Transaction{}, err
	}
	r.emitTransaction(branchID, "created")

	var t model.Transaction
	var sourceName string
	err = r.pool.QueryRow(ctx, `
		SELECT t.id::text, t.txn_seq, t.balance_source_id::text, t.direction::text, t.product_type,
			t.amount, t.fee, COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at
		FROM transactions t
		WHERE t.id = $1::uuid
	`, agentTxID).Scan(
		&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.Direction, &t.ProductType,
		&t.Amount, &t.Fee, &t.ExternalRef, &t.Note, &t.CreatedAt,
	)
	if err != nil {
		return model.Transaction{}, err
	}
	_ = r.pool.QueryRow(ctx, `
		SELECT name FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, lakupandaiSourceID, branchID).Scan(&sourceName)
	t.BalanceSource = sourceName
	return t, nil
}

func (r *Repository) LakupandaiTransfer(ctx context.Context, branchID, bankSourceID, lakupandaiSourceID, adminCashSourceID string,
	amount, commission, adminFee decimal.Decimal, externalRef, note string) error {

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
		SourceMenu:      model.SourceMenuLakupandai,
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
			SourceMenu:      model.SourceMenuLakupandai,
		}, &gid); err != nil {
			return err
		}
	}
	if err := r.lakupandaiAdminFeeTx(ctx, tx, branchID, adminCashSourceID, adminFee, &gid, externalRef); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	r.emitTransaction(branchID, "created")
	return nil
}