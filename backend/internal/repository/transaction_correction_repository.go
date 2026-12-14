package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type correctionTxRow struct {
	ID              string
	TxnSeq          int64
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
	CreatedByUserID string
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

func (r *Repository) loadCorrectionTxRow(ctx context.Context, q correctionQuerier, branchID, id string) (correctionTxRow, error) {
	var row correctionTxRow
	var saleGroup *string
	err := q.QueryRow(ctx, `
		SELECT id::text, txn_seq, branch_id::text, balance_source_id::text, direction::text,
			product_type, amount, fee,
			COALESCE(external_ref, ''), COALESCE(note, ''),
			sale_group_id, status::text, COALESCE(created_by_user_id::text, '')
		FROM transactions
		WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(
		&row.ID, &row.TxnSeq, &row.BranchID, &row.BalanceSourceID, &row.Direction,
		&row.ProductType, &row.Amount, &row.Fee,
		&row.ExternalRef, &row.Note, &saleGroup, &row.Status, &row.CreatedByUserID,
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
		SELECT id::text, txn_seq, branch_id::text, balance_source_id::text, direction::text,
			product_type, amount, fee,
			COALESCE(external_ref, ''), COALESCE(note, ''),
			sale_group_id, status::text, COALESCE(created_by_user_id::text, '')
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
			&row.ID, &row.TxnSeq, &row.BranchID, &row.BalanceSourceID, &row.Direction,
			&row.ProductType, &row.Amount, &row.Fee,
			&row.ExternalRef, &row.Note, &sg, &row.Status, &row.CreatedByUserID,
		); err != nil {
			return nil, err
		}
		row.SaleGroupID = sg
		out = append(out, row)
	}
	return out, rows.Err()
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
		if err := r.lockBalanceSourceTx(ctx, tx, branchID, in.BalanceSourceID); err != nil {
			return model.Transaction{}, err
		}
		if err := r.ensureSufficientBalance(ctx, tx, branchID, in.BalanceSourceID, outflowTotal(in.Amount, in.Fee)); err != nil {
			return model.Transaction{}, err
		}
	}
	seq, err := r.allocateTxnSeqTx(ctx, tx, branchID)
	if err != nil {
		return model.Transaction{}, err
	}
	createdBy := ""
	if user, ok := auth.UserFromContext(ctx); ok {
		createdBy = user.ID
	}
	var t model.Transaction
	err = tx.QueryRow(ctx, `
		INSERT INTO transactions (
			branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee,
			external_ref, note, sale_group_id, corrects_transaction_id, correction_group_id,
			created_by_user_id, source_menu
		) VALUES (
			$1::uuid, $2, $3, $4::transaction_direction, $5, $6, $7,
			NULLIF($8, ''), NULLIF($9, ''), $10, $11::uuid, $12::uuid, NULLIF($13, '')::uuid, $14
		)
		RETURNING id::text, txn_seq, balance_source_id::text, direction::text, product_type,
			amount, fee, COALESCE(external_ref, ''), COALESCE(note, ''), created_at, status::text,
			COALESCE(source_menu, '')
	`, branchID, seq, in.BalanceSourceID, in.Direction, productType, in.Amount, in.Fee,
		in.ExternalRef, in.Note, saleGroupID, correctsID, correctionGroupID, createdBy, model.SourceMenuKoreksi).Scan(
		&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.Direction, &t.ProductType,
		&t.Amount, &t.Fee, &t.ExternalRef, &t.Note, &t.CreatedAt, &t.Status, &t.SourceMenu,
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

	type saleToRestore struct {
		id, kind, blankID, readyID string
		qty                        int
		readyCost                  decimal.Decimal
	}
	var sales []saleToRestore
	for rows.Next() {
		var sale saleToRestore
		if err := rows.Scan(&sale.id, &sale.kind, &sale.blankID, &sale.readyID, &sale.qty, &sale.readyCost); err != nil {
			return err
		}
		sales = append(sales, sale)
	}
	if err := rows.Err(); err != nil {
		return err
	}
	rows.Close()

	for _, sale := range sales {
		restoreNote := "Pembatalan penjualan"
		if note != "" {
			restoreNote = note
		}
		switch sale.kind {
		case "act_voucher_fisik":
			if sale.blankID == "" {
				continue
			}
			if err := r.AdjustStockTx(ctx, tx, sale.blankID, branchID, sale.qty, "void_sale", restoreNote, &sale.id); err != nil {
				return err
			}
		case "voucher_ready", "accessory", "fuel_retail":
			if sale.readyID == "" || sale.qty <= 0 {
				continue
			}
			unitCost := sale.readyCost.Div(decimal.NewFromInt(int64(sale.qty)))
			if err := r.insertStockBatchTx(ctx, tx, sale.readyID, branchID, sale.qty, unitCost, restoreNote); err != nil {
				return err
			}
			if err := r.AdjustStockTx(ctx, tx, sale.readyID, branchID, sale.qty, "void_sale", restoreNote, &sale.id); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, `
			UPDATE voucher_sales SET voided_at = now() WHERE id = $1::uuid
		`, sale.id)
		if err != nil {
			return err
		}
	}
	return nil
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

// VoidTransactionGroup marks group rows voided (excluded from balance); no koreksi_batal rows.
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
		linked, err := r.transactionLinkedToBranchLoan(ctx, tx, row.ID)
		if err != nil {
			return model.TransactionCorrectionResult{}, err
		}
		if linked {
			return model.TransactionCorrectionResult{}, fmt.Errorf("terkait pinjam saldo antar cabang — batalkan lewat menu Pinjam saldo")
		}
	}

	var voided []model.Transaction
	var saleGroupForStock string
	var consignmentSaleIDs []string

	for _, row := range group {
		if row.ProductType == "consignment" {
			consignmentSaleIDs = append(consignmentSaleIDs, row.ID)
		}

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
			ID:                row.ID,
			TransactionNumber: row.TxnSeq,
			BalanceSourceID:   row.BalanceSourceID,
			Direction:         row.Direction,
			ProductType:       row.ProductType,
			Amount:            row.Amount,
			Fee:               row.Fee,
			Status:            model.TransactionStatusVoided,
			VoidedAt:          &voidedAt,
		})
		if row.SaleGroupID != nil && *row.SaleGroupID != "" {
			saleGroupForStock = *row.SaleGroupID
		}
	}

	recipientIDs := make(map[string]struct{})
	for _, row := range group {
		if row.CreatedByUserID != "" {
			recipientIDs[row.CreatedByUserID] = struct{}{}
		}
	}
	message := fmt.Sprintf("Transaksi #%d dibatalkan oleh admin. Alasan: %s", anchor.TxnSeq, reason)
	for userID := range recipientIDs {
		if err := insertNotificationTx(
			ctx, tx, userID, "transaction_voided", "Transaksi dibatalkan oleh admin", message, anchor.ID,
		); err != nil {
			return model.TransactionCorrectionResult{}, err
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
	r.emitTransaction(branchID, "voided")
	if len(recipientIDs) > 0 {
		recipients := make([]string, 0, len(recipientIDs))
		for id := range recipientIDs {
			recipients = append(recipients, id)
		}
		r.emitNotifications(recipients...)
	}
	return model.TransactionCorrectionResult{Corrections: nil, Voided: voided}, nil
}

// RefundTransaction inserts an outflow correction; original rows stay active.
func (r *Repository) RefundTransaction(ctx context.Context, branchID, anchorInID, balanceSourceID string,
	amount decimal.Decimal, note, reason string) (model.TransactionCorrectionResult, error) {
	if amount.LessThanOrEqual(decimal.Zero) {
		return model.TransactionCorrectionResult{}, fmt.Errorf("nominal refund harus lebih dari nol")
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	defer tx.Rollback(ctx)

	row, err := r.loadCorrectionTxRow(ctx, tx, branchID, anchorInID)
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

	var lockedID string
	err = tx.QueryRow(ctx, `
		SELECT id::text FROM transactions
		WHERE id = $1 AND branch_id = $2::uuid AND status = 'active'
		FOR UPDATE
	`, anchorInID, branchID).Scan(&lockedID)
	if err != nil {
		return model.TransactionCorrectionResult{}, fmt.Errorf("transaksi tidak ditemukan")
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

	maxRefundable := row.Amount.Add(row.Fee)
	var refunded decimal.Decimal
	err = tx.QueryRow(ctx, `
		SELECT COALESCE(SUM(amount), 0)
		FROM transactions
		WHERE corrects_transaction_id = $1::uuid AND product_type = $2 AND status = 'active'
	`, row.ID, model.ProductTypeKoreksiRefund).Scan(&refunded)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	if refunded.Add(amount).GreaterThan(maxRefundable) {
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
	if err := insertNotificationTx(
		ctx, tx, row.CreatedByUserID, "transaction_refunded", "Transaksi di-refund oleh admin",
		fmt.Sprintf("Refund sebesar Rp%s dicatat untuk transaksi #%d.", amount.StringFixed(0), row.TxnSeq), row.ID,
	); err != nil {
		return model.TransactionCorrectionResult{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	r.emitTransaction(branchID, "refunded")
	if row.CreatedByUserID != "" {
		r.emitNotifications(row.CreatedByUserID)
	}
	return model.TransactionCorrectionResult{Corrections: []model.Transaction{refund}, Refund: &refund}, nil
}

func (r *Repository) ListTransactionGroup(ctx context.Context, branchID, transactionID string) ([]model.Transaction, error) {
	anchor, err := r.loadCorrectionTxRow(ctx, r.pool, branchID, transactionID)
	if err != nil {
		return nil, err
	}

	var rows pgx.Rows
	if anchor.SaleGroupID == nil || *anchor.SaleGroupID == "" {
		rows, err = r.pool.Query(ctx, `
			SELECT t.id::text, t.txn_seq, t.balance_source_id::text, bs.name,
				t.direction::text, t.product_type, t.amount, t.fee,
				COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at,
				t.status::text, COALESCE(t.sale_group_id::text, ''), t.voided_at,
				COALESCE(t.void_reason, ''), COALESCE(t.source_menu, '')
			FROM transactions t
			JOIN balance_sources bs ON bs.id = t.balance_source_id AND bs.branch_id = t.branch_id
			WHERE t.id = $1::uuid AND t.branch_id = $2::uuid
		`, anchor.ID, branchID)
	} else {
		rows, err = r.pool.Query(ctx, `
			SELECT t.id::text, t.txn_seq, t.balance_source_id::text, bs.name,
				t.direction::text, t.product_type, t.amount, t.fee,
				COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at,
				t.status::text, COALESCE(t.sale_group_id::text, ''), t.voided_at,
				COALESCE(t.void_reason, ''), COALESCE(t.source_menu, '')
			FROM transactions t
			JOIN balance_sources bs ON bs.id = t.balance_source_id AND bs.branch_id = t.branch_id
			WHERE t.branch_id = $1::uuid AND t.sale_group_id = $2::uuid
			ORDER BY t.created_at ASC, t.txn_seq ASC
		`, branchID, *anchor.SaleGroupID)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []model.Transaction{}
	for rows.Next() {
		var t model.Transaction
		if err := rows.Scan(
			&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.BalanceSource,
			&t.Direction, &t.ProductType, &t.Amount, &t.Fee,
			&t.ExternalRef, &t.Note, &t.CreatedAt,
			&t.Status, &t.SaleGroupID, &t.VoidedAt,
			&t.VoidReason, &t.SourceMenu,
		); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (r *Repository) RequestTransactionCorrection(
	ctx context.Context,
	branchID, transactionID, requesterID, requestType string,
	refundAmount *decimal.Decimal,
	reason string,
) error {
	reason = strings.TrimSpace(reason)
	if reason == "" {
		return fmt.Errorf("alasan wajib diisi")
	}
	if requestType != model.CorrectionRequestTypeVoid && requestType != model.CorrectionRequestTypeRefund {
		return fmt.Errorf("jenis permintaan tidak valid")
	}

	row, err := r.loadCorrectionTxRow(ctx, r.pool, branchID, transactionID)
	if err != nil {
		return fmt.Errorf("transaksi tidak ditemukan")
	}
	if row.Status != model.TransactionStatusActive {
		return fmt.Errorf("transaksi sudah dibatalkan")
	}
	if nonVoidableProductTypes[row.ProductType] {
		return fmt.Errorf("transaksi ini tidak bisa diajukan koreksi")
	}

	if requestType == model.CorrectionRequestTypeVoid {
		group, err := r.listActiveGroupRows(ctx, r.pool, branchID, transactionID, row.SaleGroupID)
		if err != nil {
			return err
		}
		for _, g := range group {
			if nonVoidableProductTypes[g.ProductType] {
				return fmt.Errorf("transaksi ini tidak bisa dibatalkan")
			}
			linked, err := r.transactionLinkedToBranchLoan(ctx, r.pool, g.ID)
			if err != nil {
				return err
			}
			if linked {
				return fmt.Errorf("terkait pinjam saldo antar cabang — ajukan lewat menu Pinjam saldo")
			}
		}
	} else {
		if row.Direction != "in" {
			return fmt.Errorf("refund hanya dari baris uang masuk")
		}
		linked, err := r.transactionLinkedToBranchLoan(ctx, r.pool, row.ID)
		if err != nil {
			return err
		}
		if linked {
			return fmt.Errorf("terkait pinjam saldo antar cabang — ajukan lewat menu Pinjam saldo")
		}
		if refundAmount != nil {
			if refundAmount.LessThanOrEqual(decimal.Zero) {
				return fmt.Errorf("nominal refund harus lebih dari nol")
			}
			maxRefundable := row.Amount.Add(row.Fee)
			var refunded decimal.Decimal
			if err := r.pool.QueryRow(ctx, `
				SELECT COALESCE(SUM(amount), 0)
				FROM transactions
				WHERE corrects_transaction_id = $1::uuid AND product_type = $2 AND status = 'active'
			`, row.ID, model.ProductTypeKoreksiRefund).Scan(&refunded); err != nil {
				return err
			}
			if refunded.Add(*refundAmount).GreaterThan(maxRefundable) {
				return fmt.Errorf("nominal refund melebihi uang masuk pada transaksi ini")
			}
		}
	}

	var requesterName, requesterEmail string
	if requesterID != "" {
		_ = r.pool.QueryRow(ctx, `
			SELECT name, email FROM users WHERE id = $1::uuid
		`, requesterID).Scan(&requesterName, &requesterEmail)
	}
	requesterLabel := strings.TrimSpace(requesterName)
	if requesterLabel == "" {
		requesterLabel = strings.TrimSpace(requesterEmail)
	}
	if requesterLabel == "" {
		requesterLabel = "Operator"
	}

	var branchName string
	_ = r.pool.QueryRow(ctx, `SELECT name FROM branches WHERE id = $1::uuid`, branchID).Scan(&branchName)
	if branchName == "" {
		branchName = branchID
	}

	var sourceName string
	_ = r.pool.QueryRow(ctx, `
		SELECT name FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, row.BalanceSourceID, branchID).Scan(&sourceName)
	if sourceName == "" {
		sourceName = row.BalanceSourceID
	}

	trxLabel := fmt.Sprintf("TRX-%06d", row.TxnSeq)
	productLabel := model.ProductTypeLabel(row.ProductType)
	totalAmount := row.Amount.Add(row.Fee)

	var eventType, title, message string
	if requestType == model.CorrectionRequestTypeVoid {
		eventType = model.NotificationEventVoidRequested
		title = "Permintaan batalkan transaksi"
		message = fmt.Sprintf(
			"%s mengajukan pembatalan transaksi %s (%s · %s · Rp%s) di cabang %s. Alasan: %s",
			requesterLabel, trxLabel, productLabel, sourceName, totalAmount.StringFixed(0), branchName, reason,
		)
	} else {
		eventType = model.NotificationEventRefundRequested
		title = "Permintaan refund transaksi"
		refundNominal := totalAmount
		if refundAmount != nil {
			refundNominal = *refundAmount
		}
		message = fmt.Sprintf(
			"%s mengajukan refund transaksi %s (%s · %s · nominal refund Rp%s) di cabang %s. Alasan: %s",
			requesterLabel, trxLabel, productLabel, sourceName, refundNominal.StringFixed(0), branchName, reason,
		)
	}

	rows, err := r.pool.Query(ctx, `
		INSERT INTO notifications (user_id, event_type, title, message, transaction_id)
		SELECT id, $1, $2, $3, $4::uuid
		FROM users
		WHERE role = 'admin' AND is_active = true
		RETURNING user_id::text
	`, eventType, title, message, row.ID)
	if err != nil {
		return err
	}
	defer rows.Close()

	var adminIDs []string
	for rows.Next() {
		var adminID string
		if err := rows.Scan(&adminID); err != nil {
			return err
		}
		adminIDs = append(adminIDs, adminID)
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if len(adminIDs) == 0 {
		return fmt.Errorf("tidak ada admin aktif untuk menerima notifikasi")
	}
	r.emitNotifications(adminIDs...)
	return nil
}
