package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type correctionTxRow struct {
	ID              string
	BranchID        string
	BalanceSourceID string
	Direction       string
	ProductType     string
	Amount          decimal.Decimal
	Fee             decimal.Decimal
	ExternalRef     string
	Note            string
	SaleGroupID     *string
	Status          string
}

type correctionQuerier interface {
	rowQuerier
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

var nonVoidableProductTypes = map[string]bool{
	model.ProductTypeKoreksiBatal:            true,
	model.ProductTypeKoreksiRefund:           true,
	model.ProductTypePenyesuaian:             true,
	model.ProductTypeSaldoAwal:               true,
	model.ProductTypePinjamanAntarCabang:     true,
}

func reverseDirection(dir string) string {
	if dir == "in" {
		return "out"
	}
	return "in"
}

func (r *Repository) loadCorrectionTxRow(ctx context.Context, q correctionQuerier, branchID, id string) (correctionTxRow, error) {
	var row correctionTxRow
	var saleGroup *string
	err := q.QueryRow(ctx, `
		SELECT id::text, branch_id::text, balance_source_id::text, direction::text,
			product_type, amount, fee,
			COALESCE(external_ref, ''), COALESCE(note, ''),
			sale_group_id, status::text
		FROM transactions
		WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(
		&row.ID, &row.BranchID, &row.BalanceSourceID, &row.Direction,
		&row.ProductType, &row.Amount, &row.Fee,
		&row.ExternalRef, &row.Note, &saleGroup, &row.Status,
	)
	row.SaleGroupID = saleGroup
	if errors.Is(err, pgx.ErrNoRows) {
		return row, ErrNotFound
	}
	return row, err
}

func (r *Repository) listActiveGroupRows(ctx context.Context, q correctionQuerier, branchID, anchorID string, saleGroupID *string) ([]correctionTxRow, error) {
	if saleGroupID == nil || *saleGroupID == "" {
		row, err := r.loadCorrectionTxRow(ctx, q, branchID, anchorID)
		if err != nil {
			return nil, err
		}
		return []correctionTxRow{row}, nil
	}
	rows, err := q.Query(ctx, `
		SELECT id::text, branch_id::text, balance_source_id::text, direction::text,
			product_type, amount, fee,
			COALESCE(external_ref, ''), COALESCE(note, ''),
			sale_group_id, status::text
		FROM transactions
		WHERE branch_id = $1::uuid AND sale_group_id = $2::uuid AND status = 'active'
			AND product_type NOT IN ('koreksi_batal', 'koreksi_refund')
		ORDER BY created_at ASC
	`, branchID, *saleGroupID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []correctionTxRow
	for rows.Next() {
		var row correctionTxRow
		var sg *string
		if err := rows.Scan(
			&row.ID, &row.BranchID, &row.BalanceSourceID, &row.Direction,
			&row.ProductType, &row.Amount, &row.Fee,
			&row.ExternalRef, &row.Note, &sg, &row.Status,
		); err != nil {
			return nil, err
		}
		row.SaleGroupID = sg
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *Repository) hasActiveCorrectionChild(ctx context.Context, q correctionQuerier, txID string) (bool, error) {
	var n int
	err := q.QueryRow(ctx, `
		SELECT COUNT(*) FROM transactions
		WHERE corrects_transaction_id = $1::uuid AND status = 'active'
			AND product_type IN ('koreksi_batal', 'koreksi_refund')
	`, txID).Scan(&n)
	return n > 0, err
}

func (r *Repository) lockAndLoadActiveGroupRows(ctx context.Context, tx pgx.Tx, branchID, anchorID string, saleGroupID *string) ([]correctionTxRow, error) {
	if saleGroupID == nil || *saleGroupID == "" {
		var lockedID string
		err := tx.QueryRow(ctx, `
			SELECT id::text FROM transactions
			WHERE id = $1 AND branch_id = $2::uuid AND status = 'active'
				AND product_type NOT IN ('koreksi_batal', 'koreksi_refund')
			FOR UPDATE
		`, anchorID, branchID).Scan(&lockedID)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, fmt.Errorf("transaksi tidak ditemukan atau sudah dibatalkan")
		}
		if err != nil {
			return nil, err
		}
		return r.listActiveGroupRows(ctx, tx, branchID, anchorID, saleGroupID)
	}
	rows, err := tx.Query(ctx, `
		SELECT id::text FROM transactions
		WHERE branch_id = $1::uuid AND sale_group_id = $2::uuid AND status = 'active'
			AND product_type NOT IN ('koreksi_batal', 'koreksi_refund')
		FOR UPDATE
	`, branchID, *saleGroupID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return nil, fmt.Errorf("transaksi tidak ditemukan atau sudah dibatalkan")
	}
	return r.listActiveGroupRows(ctx, tx, branchID, anchorID, saleGroupID)
}

func (r *Repository) transactionLinkedToBranchLoan(ctx context.Context, q correctionQuerier, txID string) (bool, error) {
	var n int
	err := q.QueryRow(ctx, `
		SELECT COUNT(*) FROM branch_loans
		WHERE lender_out_transaction_id = $1::uuid
			OR borrower_in_transaction_id = $1::uuid
			OR settlement_borrower_out_transaction_id = $1::uuid
			OR settlement_lender_in_transaction_id = $1::uuid
	`, txID).Scan(&n)
	return n > 0, err
}

func (r *Repository) insertCorrectionRowTx(
	ctx context.Context, tx pgx.Tx, branchID string, in model.CreateTransactionInput,
	saleGroupID *string, correctsID, correctionGroupID, productType string,
) (model.Transaction, error) {
	if in.Direction == "out" && !productTypeSkipsBalanceGuard(productType) {
		if err := r.ensureSufficientBalance(ctx, tx, branchID, in.BalanceSourceID, outflowTotal(in.Amount, in.Fee)); err != nil {
			return model.Transaction{}, err
		}
	}
	var t model.Transaction
	err := tx.QueryRow(ctx, `
		INSERT INTO transactions (
			branch_id, balance_source_id, direction, product_type, amount, fee,
			external_ref, note, sale_group_id, corrects_transaction_id, correction_group_id
		) VALUES (
			$1::uuid, $2, $3::transaction_direction, $4, $5, $6,
			NULLIF($7, ''), NULLIF($8, ''), $9, $10::uuid, $11::uuid
		)
		RETURNING id::text, balance_source_id::text, direction::text, product_type,
			amount, fee, COALESCE(external_ref, ''), COALESCE(note, ''), created_at, status::text
	`, branchID, in.BalanceSourceID, in.Direction, productType, in.Amount, in.Fee,
		in.ExternalRef, in.Note, saleGroupID, correctsID, correctionGroupID).Scan(
		&t.ID, &t.BalanceSourceID, &t.Direction, &t.ProductType,
		&t.Amount, &t.Fee, &t.ExternalRef, &t.Note, &t.CreatedAt, &t.Status,
	)
	return t, err
}

func (r *Repository) voidRestoreStockTx(ctx context.Context, tx pgx.Tx, branchID string, saleGroupID string, note string) error {
	rows, err := tx.Query(ctx, `
		SELECT id::text, kind::text, COALESCE(blank_variant_id::text, ''),
			COALESCE(ready_variant_id::text, ''), qty, ready_cost
		FROM voucher_sales
		WHERE sale_group_id = $1::uuid AND branch_id = $2::uuid AND voided_at IS NULL
	`, saleGroupID, branchID)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var saleID, kind, blankID, readyID string
		var qty int
		var readyCost decimal.Decimal
		if err := rows.Scan(&saleID, &kind, &blankID, &readyID, &qty, &readyCost); err != nil {
			return err
		}
		restoreNote := "Pembatalan penjualan"
		if note != "" {
			restoreNote = note
		}
		switch kind {
		case "act_voucher_fisik":
			if blankID == "" {
				continue
			}
			if err := r.AdjustStockTx(ctx, tx, blankID, branchID, qty, "void_sale", restoreNote, &saleID); err != nil {
				return err
			}
		case "voucher_ready", "accessory":
			if readyID == "" || qty <= 0 {
				continue
			}
			unitCost := readyCost.Div(decimal.NewFromInt(int64(qty)))
			if err := r.insertStockBatchTx(ctx, tx, readyID, branchID, qty, unitCost, restoreNote); err != nil {
				return err
			}
			if err := r.AdjustStockTx(ctx, tx, readyID, branchID, qty, "void_sale", restoreNote, &saleID); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, `
			UPDATE voucher_sales SET voided_at = now() WHERE id = $1::uuid
		`, saleID)
		if err != nil {
			return err
		}
	}
	return rows.Err()
}

func (r *Repository) voidConsignmentForSaleTx(ctx context.Context, tx pgx.Tx, branchID string, saleTxIDs []string) error {
	for _, saleTxID := range saleTxIDs {
		var payableID, stockID, status string
		err := tx.QueryRow(ctx, `
			SELECT id::text, COALESCE(consignment_stock_id::text, ''), status::text
			FROM consignment_payables
			WHERE branch_id = $1::uuid AND sale_transaction_id = $2::uuid
		`, branchID, saleTxID).Scan(&payableID, &stockID, &status)
		if errors.Is(err, pgx.ErrNoRows) {
			continue
		}
		if err != nil {
			return err
		}
		if status == "settled" {
			return fmt.Errorf("penjualan titip sudah dilunasi — batalkan lewat menu titip jual")
		}
		if status == "voided" {
			continue
		}
		tag, err := tx.Exec(ctx, `
			UPDATE consignment_payables SET status = 'voided' WHERE id = $1 AND status = 'open'
		`, payableID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return fmt.Errorf("hutang titip tidak bisa dibatalkan")
		}
		if stockID != "" {
			if err := r.incrementConsignmentStockTx(ctx, tx, branchID, stockID); err != nil {
				return err
			}
		}
	}
	return nil
}

func (r *Repository) incrementConsignmentStockTx(ctx context.Context, tx pgx.Tx, branchID, stockID string) error {
	tag, err := tx.Exec(ctx, `
		UPDATE consignment_stock SET qty = qty + 1, updated_at = now()
		WHERE id = $1 AND branch_id = $2::uuid
	`, stockID, branchID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("stok titip tidak ditemukan")
	}
	return nil
}

func (r *Repository) scanCorrectionResult(ctx context.Context, branchID string, t model.Transaction, sourceID string) model.Transaction {
	var name string
	_ = r.pool.QueryRow(ctx, `
		SELECT name FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, sourceID, branchID).Scan(&name)
	t.BalanceSource = name
	return t
}

// VoidTransactionGroup marks group rows voided and inserts active reversal entries.
func (r *Repository) VoidTransactionGroup(ctx context.Context, branchID, anchorID, userID, reason string) (model.TransactionCorrectionResult, error) {
	reason = strings.TrimSpace(reason)
	if reason == "" {
		return model.TransactionCorrectionResult{}, fmt.Errorf("alasan pembatalan wajib diisi")
	}

	anchor, err := r.loadCorrectionTxRow(ctx, r.pool, branchID, anchorID)
	if err != nil {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi tidak ditemukan")
	}
	if anchor.Status != model.TransactionStatusActive {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi sudah dibatalkan")
	}
	if nonVoidableProductTypes[anchor.ProductType] {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi ini tidak bisa dibatalkan dari sini")
	}

	correctionGroupID := uuid.New().String()
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	defer tx.Rollback(ctx)

	group, err := r.lockAndLoadActiveGroupRows(ctx, tx, branchID, anchorID, anchor.SaleGroupID)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	for _, row := range group {
		if nonVoidableProductTypes[row.ProductType] {
			return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi ini tidak bisa dibatalkan dari sini")
		}
		hasChild, err := r.hasActiveCorrectionChild(ctx, tx, row.ID)
		if err != nil {
			return model.TransactionCorrectionResult{}, err
		}
		if hasChild {
			return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi ini sudah pernah dikoreksi")
		}
		linked, err := r.transactionLinkedToBranchLoan(ctx, tx, row.ID)
		if err != nil {
			return model.TransactionCorrectionResult{}, err
		}
		if linked {
			return model.TransactionCorrectionResult{}, fmt.Errorf("terkait pinjam saldo antar cabang — batalkan lewat menu Pinjam saldo")
		}
	}

	var corrections []model.Transaction
	var voided []model.Transaction
	var saleGroupForStock string
	var consignmentSaleIDs []string

	for _, row := range group {
		if row.ProductType == "consignment" {
			consignmentSaleIDs = append(consignmentSaleIDs, row.ID)
		}
		revDir := reverseDirection(row.Direction)
		note := fmt.Sprintf("Pembatalan: %s", reason)
		rev, err := r.insertCorrectionRowTx(ctx, tx, branchID, model.CreateTransactionInput{
			BalanceSourceID: row.BalanceSourceID,
			Direction:       revDir,
			Amount:          row.Amount,
			Fee:             row.Fee,
			ExternalRef:     row.ExternalRef,
			Note:            note,
		}, nil, row.ID, correctionGroupID, model.ProductTypeKoreksiBatal)
		if err != nil {
			return model.TransactionCorrectionResult{}, err
		}
		rev = r.scanCorrectionResult(ctx, branchID, rev, row.BalanceSourceID)
		corrections = append(corrections, rev)

		var voidedAt time.Time
		err = tx.QueryRow(ctx, `
			UPDATE transactions
			SET status = 'voided', voided_at = now(), voided_by_user_id = NULLIF($3, '')::uuid, void_reason = $4
			WHERE id = $1 AND branch_id = $2::uuid AND status = 'active'
			RETURNING voided_at
		`, row.ID, branchID, userID, reason).Scan(&voidedAt)
		if err != nil {
			return model.TransactionCorrectionResult{}, err
		}
		voided = append(voided, model.Transaction{
			ID:              row.ID,
			BalanceSourceID: row.BalanceSourceID,
			Direction:       row.Direction,
			ProductType:     row.ProductType,
			Amount:          row.Amount,
			Fee:             row.Fee,
			Status:          model.TransactionStatusVoided,
			VoidedAt:        &voidedAt,
		})
		if row.SaleGroupID != nil && *row.SaleGroupID != "" {
			saleGroupForStock = *row.SaleGroupID
		}
	}

	if len(consignmentSaleIDs) > 0 {
		if err := r.voidConsignmentForSaleTx(ctx, tx, branchID, consignmentSaleIDs); err != nil {
			return model.TransactionCorrectionResult{}, err
		}
	}
	if saleGroupForStock != "" {
		if err := r.voidRestoreStockTx(ctx, tx, branchID, saleGroupForStock, reason); err != nil {
			return model.TransactionCorrectionResult{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	return model.TransactionCorrectionResult{Corrections: corrections, Voided: voided}, nil
}

// RefundTransaction inserts an outflow correction; original rows stay active.
func (r *Repository) RefundTransaction(ctx context.Context, branchID, anchorInID, balanceSourceID string,
	amount decimal.Decimal, note, reason string) (model.TransactionCorrectionResult, error) {
	if amount.LessThanOrEqual(decimal.Zero) {
		return model.TransactionCorrectionResult{}, fmt.Errorf("nominal refund harus lebih dari nol")
	}

	row, err := r.loadCorrectionTxRow(ctx, r.pool, branchID, anchorInID)
	if err != nil {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi tidak ditemukan")
	}
	if row.Status != model.TransactionStatusActive {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi tidak aktif")
	}
	if row.Direction != "in" {
		return model.TransactionCorrectionResult{}, fmt.Errorf("refund hanya dari baris uang masuk")
	}
	if nonVoidableProductTypes[row.ProductType] || row.ProductType == model.ProductTypeKoreksiBatal {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi ini tidak bisa di-refund")
	}

	sourceID := balanceSourceID
	if sourceID == "" {
		sourceID = row.BalanceSourceID
	}
	ok, err := r.BalanceSourceExists(ctx, branchID, sourceID)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	if !ok {
		return model.TransactionCorrectionResult{}, fmt.Errorf("sumber saldo tidak ditemukan")
	}

	var refunded decimal.Decimal
	err = r.pool.QueryRow(ctx, `
		SELECT COALESCE(SUM(amount), 0)
		FROM transactions
		WHERE corrects_transaction_id = $1::uuid AND product_type = $2 AND status = 'active'
	`, row.ID, model.ProductTypeKoreksiRefund).Scan(&refunded)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	if refunded.Add(amount).GreaterThan(row.Amount) {
		return model.TransactionCorrectionResult{}, fmt.Errorf("nominal refund melebihi uang masuk pada transaksi ini")
	}

	noteText := strings.TrimSpace(note)
	if reason != "" {
		if noteText != "" {
			noteText = reason + " — " + noteText
		} else {
			noteText = reason
		}
	}
	if noteText == "" {
		noteText = "Refund ke pelanggan"
	}

	correctionGroupID := uuid.New().String()
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	defer tx.Rollback(ctx)

	refund, err := r.insertCorrectionRowTx(ctx, tx, branchID, model.CreateTransactionInput{
		BalanceSourceID: sourceID,
		Direction:       "out",
		Amount:          amount,
		Fee:             decimal.Zero,
		Note:            noteText,
	}, nil, row.ID, correctionGroupID, model.ProductTypeKoreksiRefund)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	refund = r.scanCorrectionResult(ctx, branchID, refund, sourceID)

	if err := tx.Commit(ctx); err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	return model.TransactionCorrectionResult{Corrections: []model.Transaction{refund}, Refund: &refund}, nil
}