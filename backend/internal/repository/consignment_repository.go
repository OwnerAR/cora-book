package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) InsertConsignmentPayable(ctx context.Context, tx pgx.Tx, p model.ConsignmentPayable) (model.ConsignmentPayable, error) {
	err := tx.QueryRow(ctx, `
		INSERT INTO consignment_payables (
			branch_id, supplier_name, item_note, sale_amount, commission, modal_amount,
			status, sale_transaction_id, consignment_stock_id
		) VALUES ($1::uuid, $2, $3, $4, $5, $6, 'open', $7, NULLIF($8, '')::uuid)
		RETURNING id::text, created_at
	`, p.BranchID, p.SupplierName, p.ItemNote, p.SaleAmount, p.Commission, p.ModalAmount, p.SaleTransactionID, p.ConsignmentStockID).
		Scan(&p.ID, &p.CreatedAt)
	p.Status = "open"
	return p, err
}

func (r *Repository) ListConsignmentPayables(ctx context.Context, branchID, status string) ([]model.ConsignmentPayable, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id::text, branch_id::text, supplier_name, item_note,
			sale_amount, commission, modal_amount, status::text,
			COALESCE(sale_transaction_id::text, ''),
			COALESCE(settlement_transaction_id::text, ''),
			COALESCE(consignment_stock_id::text, ''),
			created_at, settled_at
		FROM consignment_payables
		WHERE branch_id = $1::uuid AND ($2 = '' OR status::text = $2)
		ORDER BY created_at DESC
	`, branchID, status)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ConsignmentPayable
	for rows.Next() {
		var p model.ConsignmentPayable
		var settledAt *time.Time
		if err := rows.Scan(&p.ID, &p.BranchID, &p.SupplierName, &p.ItemNote,
			&p.SaleAmount, &p.Commission, &p.ModalAmount, &p.Status,
			&p.SaleTransactionID, &p.SettlementTransactionID, &p.ConsignmentStockID, &p.CreatedAt, &settledAt); err != nil {
			return nil, err
		}
		p.SettledAt = settledAt
		out = append(out, p)
	}
	return out, rows.Err()
}

func (r *Repository) GetConsignmentPayable(ctx context.Context, branchID, id string) (model.ConsignmentPayable, error) {
	var p model.ConsignmentPayable
	var settledAt *time.Time
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, branch_id::text, supplier_name, item_note,
			sale_amount, commission, modal_amount, status::text,
			COALESCE(sale_transaction_id::text, ''),
			COALESCE(settlement_transaction_id::text, ''),
			COALESCE(consignment_stock_id::text, ''),
			created_at, settled_at
		FROM consignment_payables
		WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(&p.ID, &p.BranchID, &p.SupplierName, &p.ItemNote,
		&p.SaleAmount, &p.Commission, &p.ModalAmount, &p.Status,
		&p.SaleTransactionID, &p.SettlementTransactionID, &p.ConsignmentStockID, &p.CreatedAt, &settledAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return p, ErrNotFound
	}
	p.SettledAt = settledAt
	return p, err
}

func (r *Repository) SettleConsignmentPayable(ctx context.Context, branchID, id, settlementTxID string) error {
	tag, err := r.pool.Exec(ctx, `
		UPDATE consignment_payables
		SET status = 'settled', settlement_transaction_id = $3, settled_at = now()
		WHERE id = $1 AND branch_id = $2::uuid AND status = 'open'
	`, id, branchID, settlementTxID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) ConsignmentSale(ctx context.Context, branchID, stockID, cashSourceID string,
	saleAmount, commission decimal.Decimal) (model.ConsignmentPayable, error) {

	modal := saleAmount.Sub(commission)
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	defer tx.Rollback(ctx)

	stock, err := r.DecrementConsignmentStockTx(ctx, tx, branchID, stockID)
	if err == ErrNotFound {
		return model.ConsignmentPayable{}, fmt.Errorf("stok titip tidak cukup atau tidak ditemukan")
	}
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	itemNote := stock.ProductName
	supplierName := stock.SupplierName

	saleTxID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     "consignment",
		Amount:          modal,
		Fee:             commission,
		Note:            itemNote,
		SourceMenu:      model.SourceMenuTitipJual,
	}, nil)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	t := model.Transaction{ID: saleTxID}

	p := model.ConsignmentPayable{
		BranchID:           branchID,
		SupplierName:       supplierName,
		ItemNote:           itemNote,
		SaleAmount:         saleAmount,
		Commission:         commission,
		ModalAmount:        modal,
		SaleTransactionID:  t.ID,
		ConsignmentStockID: stock.ID,
	}
	p, err = r.InsertConsignmentPayable(ctx, tx, p)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.ConsignmentPayable{}, err
	}
	r.emitTransaction(branchID, "created")
	return p, nil
}

func (r *Repository) ConsignmentSettle(ctx context.Context, branchID, payableID, cashSourceID, note string) (model.ConsignmentPayable, error) {
	p, err := r.GetConsignmentPayable(ctx, branchID, payableID)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	if p.Status != "open" {
		return model.ConsignmentPayable{}, fmt.Errorf("hutang sudah lunas")
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	defer tx.Rollback(ctx)

	noteText := note
	if noteText == "" {
		noteText = "Setor modal titip — " + p.SupplierName
	}
	txID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "out",
		ProductType:     "consignment",
		Amount:          p.ModalAmount,
		Fee:             decimal.Zero,
		Note:            noteText,
		SourceMenu:      model.SourceMenuTitipJual,
	}, nil)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}

	tag, err := tx.Exec(ctx, `
		UPDATE consignment_payables
		SET status = 'settled', settlement_transaction_id = $3, settled_at = now()
		WHERE id = $1 AND branch_id = $2::uuid AND status = 'open'
	`, payableID, branchID, txID)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	if tag.RowsAffected() == 0 {
		return model.ConsignmentPayable{}, ErrNotFound
	}
	if err := tx.Commit(ctx); err != nil {
		return model.ConsignmentPayable{}, err
	}
	r.emitTransaction(branchID, "created")
	return r.GetConsignmentPayable(ctx, branchID, payableID)
}