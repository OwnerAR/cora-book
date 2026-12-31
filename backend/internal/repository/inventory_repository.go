package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) ListVariants(ctx context.Context, organizationID string, activeOnly bool) ([]model.ProductVariant, error) {
	q := `SELECT id::text, name, provider, variant_type::text, cost_price,
		COALESCE(default_sell_price, 0), is_active FROM product_variants
		WHERE organization_id = $1::uuid`
	if activeOnly {
		q += ` AND is_active = true`
	}
	q += ` ORDER BY name`
	rows, err := r.pool.Query(ctx, q, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ProductVariant
	for rows.Next() {
		var v model.ProductVariant
		var dsp decimal.Decimal
		if err := rows.Scan(&v.ID, &v.Name, &v.Provider, &v.VariantType, &v.CostPrice, &dsp, &v.IsActive); err != nil {
			return nil, err
		}
		if !dsp.IsZero() {
			v.DefaultSellPrice = dsp
		}
		out = append(out, v)
	}
	return out, rows.Err()
}

func (r *Repository) GetVariant(ctx context.Context, id string) (model.ProductVariant, error) {
	var v model.ProductVariant
	var dsp decimal.Decimal
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, name, provider, variant_type::text, cost_price,
			COALESCE(default_sell_price, 0), is_active
		FROM product_variants WHERE id = $1
	`, id).Scan(&v.ID, &v.Name, &v.Provider, &v.VariantType, &v.CostPrice, &dsp, &v.IsActive)
	if errors.Is(err, pgx.ErrNoRows) {
		return v, ErrNotFound
	}
	if !dsp.IsZero() {
		v.DefaultSellPrice = dsp
	}
	return v, err
}

func (r *Repository) CreateVariant(ctx context.Context, organizationID string, v model.ProductVariant) (model.ProductVariant, error) {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO product_variants (name, provider, variant_type, cost_price, default_sell_price, organization_id)
		VALUES ($1, $2, $3::variant_type, $4, NULLIF($5, 0), $6::uuid)
		RETURNING id::text
	`, v.Name, v.Provider, v.VariantType, v.CostPrice, v.DefaultSellPrice, organizationID).Scan(&v.ID)
	return v, err
}

func (r *Repository) ListStockByBranch(ctx context.Context, branchID string) ([]model.StockLevel, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT sl.variant_id::text, pv.name, sl.branch_id::text, sl.qty
		FROM stock_levels sl
		JOIN product_variants pv ON pv.id = sl.variant_id
		WHERE sl.branch_id = $1
		ORDER BY pv.name
	`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.StockLevel
	for rows.Next() {
		var s model.StockLevel
		if err := rows.Scan(&s.VariantID, &s.VariantName, &s.BranchID, &s.Qty); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (r *Repository) ListAllStock(ctx context.Context) ([]model.StockLevel, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT sl.variant_id::text, pv.name, sl.branch_id::text, sl.qty
		FROM stock_levels sl
		JOIN product_variants pv ON pv.id = sl.variant_id
		JOIN branches b ON b.id = sl.branch_id
		ORDER BY b.name, pv.name
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.StockLevel
	for rows.Next() {
		var s model.StockLevel
		if err := rows.Scan(&s.VariantID, &s.VariantName, &s.BranchID, &s.Qty); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (r *Repository) ReceiveStock(ctx context.Context, variantID, branchID string, qty int, unitCost decimal.Decimal, note string) error {
	if qty <= 0 {
		return fmt.Errorf("jumlah terima stok harus lebih dari nol")
	}
	v, err := r.GetVariant(ctx, variantID)
	if err != nil {
		return fmt.Errorf("varian tidak ditemukan")
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	fifo := model.VariantUsesFIFO(v.VariantType)
	if fifo {
		if unitCost.IsNegative() {
			return fmt.Errorf("HPP per lembar tidak valid")
		}
		if err := r.insertStockBatchTx(ctx, tx, variantID, branchID, qty, unitCost, note); err != nil {
			return err
		}
	}

	if err := r.AdjustStockTx(ctx, tx, variantID, branchID, qty, "receive", note, nil); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (r *Repository) ReceiveFuelStock(ctx context.Context, variantID, branchID, cashSourceID string, qty int, totalPaid decimal.Decimal, note string) error {
	if qty <= 0 {
		return fmt.Errorf("jumlah terima stok harus lebih dari nol")
	}
	if totalPaid.LessThanOrEqual(decimal.Zero) {
		return fmt.Errorf("total bayar harus lebih dari nol")
	}
	v, err := r.GetVariant(ctx, variantID)
	if err != nil {
		return fmt.Errorf("varian tidak ditemukan")
	}
	if v.VariantType != model.VariantTypeFuelRetail {
		return fmt.Errorf("varian bukan bensin eceran")
	}
	unitCost := totalPaid.Div(decimal.NewFromInt(int64(qty)))

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	if err := r.insertStockBatchTx(ctx, tx, variantID, branchID, qty, unitCost, note); err != nil {
		return err
	}
	if err := r.AdjustStockTx(ctx, tx, variantID, branchID, qty, "receive_fuel", note, nil); err != nil {
		return err
	}
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "out",
		ProductType:     model.ProductTypeFuelPurchase,
		Amount:          totalPaid,
		Fee:             decimal.Zero,
		Note:            note,
		SourceMenu:      model.SourceMenuStok,
	}, nil); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	r.emitTransaction(branchID, "created")
	return nil
}

func (r *Repository) ListStockBatches(ctx context.Context) ([]model.StockBatch, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT sb.id::text, sb.variant_id::text, pv.name, sb.branch_id::text,
			sb.qty_remaining, sb.unit_cost, sb.received_at, sb.note
		FROM stock_batches sb
		JOIN product_variants pv ON pv.id = sb.variant_id
		WHERE sb.qty_remaining > 0
		  AND pv.variant_type IN ('voucher_ready', 'accessory', 'fuel_retail')
		ORDER BY sb.received_at ASC, sb.id ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.StockBatch
	for rows.Next() {
		var b model.StockBatch
		if err := rows.Scan(&b.ID, &b.VariantID, &b.VariantName, &b.BranchID, &b.QtyRemaining, &b.UnitCost, &b.ReceivedAt, &b.Note); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (r *Repository) AdjustStockTx(ctx context.Context, tx pgx.Tx, variantID, branchID string, delta int, reason, note string, refSaleID *string) error {
	var qty int
	err := tx.QueryRow(ctx, `
		SELECT qty FROM stock_levels
		WHERE variant_id = $1 AND branch_id = $2
		FOR UPDATE
	`, variantID, branchID).Scan(&qty)
	if errors.Is(err, pgx.ErrNoRows) {
		if delta < 0 {
			return fmt.Errorf("stok tidak mencukupi")
		}
		qty = 0
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_levels (variant_id, branch_id, qty) VALUES ($1, $2, 0)
		`, variantID, branchID)
		if err != nil {
			return err
		}
	} else if err != nil {
		return err
	}
	newQty := qty + delta
	if newQty < 0 {
		return fmt.Errorf("stok tidak mencukupi")
	}
	_, err = tx.Exec(ctx, `
		UPDATE stock_levels SET qty = $3 WHERE variant_id = $1 AND branch_id = $2
	`, variantID, branchID, newQty)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO stock_movements (variant_id, branch_id, delta, reason, note, ref_sale_id)
		VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6)
	`, variantID, branchID, delta, reason, note, refSaleID)
	return err
}

func (r *Repository) SetTargetStockQty(ctx context.Context, branchID, variantID string, targetQty int, note string) error {
	if targetQty < 0 {
		return fmt.Errorf("stok riil tidak boleh negatif")
	}
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var qty int
	err = tx.QueryRow(ctx, `
		SELECT qty FROM stock_levels
		WHERE variant_id = $1 AND branch_id = $2
		FOR UPDATE
	`, variantID, branchID).Scan(&qty)
	if errors.Is(err, pgx.ErrNoRows) {
		return fmt.Errorf("varian tidak ditemukan di cabang ini")
	}
	if err != nil {
		return err
	}
	delta := targetQty - qty
	if delta == 0 {
		return tx.Commit(ctx)
	}
	if err := r.AdjustStockTx(ctx, tx, variantID, branchID, delta, "opname_adjust", note, nil); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ListActivationProfiles(ctx context.Context, organizationID string, activeOnly bool) ([]model.ActivationProfile, error) {
	q := `
		SELECT p.id::text, p.name, p.provider, p.blank_variant_id::text, pv.name,
			p.default_ppob_amount, COALESCE(p.default_sell_price, 0), p.is_active
		FROM voucher_activation_profiles p
		JOIN product_variants pv ON pv.id = p.blank_variant_id
			AND pv.organization_id = $1
		WHERE p.organization_id = $1`
	if activeOnly {
		q += ` AND p.is_active = true`
	}
	q += ` ORDER BY p.name`
	rows, err := r.pool.Query(ctx, q, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ActivationProfile
	for rows.Next() {
		var p model.ActivationProfile
		var dsp decimal.Decimal
		if err := rows.Scan(&p.ID, &p.Name, &p.Provider, &p.BlankVariantID, &p.BlankVariantName,
			&p.DefaultPpobAmount, &dsp, &p.IsActive); err != nil {
			return nil, err
		}
		if !dsp.IsZero() {
			p.DefaultSellPrice = dsp
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func (r *Repository) CreateActivationProfile(ctx context.Context, organizationID string, p model.ActivationProfile) (model.ActivationProfile, error) {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO voucher_activation_profiles
			(organization_id, name, provider, blank_variant_id, default_ppob_amount, default_sell_price)
		VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))
		RETURNING id::text
	`, organizationID, p.Name, p.Provider, p.BlankVariantID, p.DefaultPpobAmount, p.DefaultSellPrice).Scan(&p.ID)
	return p, err
}

func (r *Repository) insertTransactionTx(ctx context.Context, tx pgx.Tx, in model.CreateTransactionInput, saleGroupID *string) error {
	_, err := r.insertTransactionTxReturningID(ctx, tx, in, saleGroupID)
	return err
}

func (r *Repository) insertTransactionTxReturningID(ctx context.Context, tx pgx.Tx, in model.CreateTransactionInput, saleGroupID *string) (string, error) {
	if in.Direction == "out" && !productTypeSkipsBalanceGuard(in.ProductType) {
		if err := r.lockBalanceSourceTx(ctx, tx, in.BranchID, in.BalanceSourceID); err != nil {
			return "", err
		}
		if err := r.ensureSufficientBalance(ctx, tx, in.BranchID, in.BalanceSourceID, outflowTotal(in.Amount, in.Fee)); err != nil {
			return "", err
		}
	}
	seq, err := r.allocateTxnSeqTx(ctx, tx, in.BranchID)
	if err != nil {
		return "", err
	}
	createdBy := ""
	if user, ok := auth.UserFromContext(ctx); ok {
		createdBy = user.ID
	}
	var id string
	err = tx.QueryRow(ctx, `
		INSERT INTO transactions (
			branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee,
			external_ref, note, sale_group_id, created_by_user_id, source_menu, is_expense
		) VALUES ($1::uuid, $2, $3, $4::transaction_direction, $5, $6, $7,
			NULLIF($8, ''), NULLIF($9, ''), $10, NULLIF($11, '')::uuid, COALESCE(NULLIF($12, ''), 'catat'), $13)
		RETURNING id::text
	`, in.BranchID, seq, in.BalanceSourceID, in.Direction, in.ProductType, in.Amount, in.Fee,
		in.ExternalRef, in.Note, saleGroupID, createdBy, in.SourceMenu, in.IsExpense).Scan(&id)
	return id, err
}

func (r *Repository) SellActVoucherFisik(ctx context.Context, branchID, blankVariantID, ppobSourceID, cashSourceID string,
	ppobAmount, sellAmount decimal.Decimal, qty int, profileID *string, externalRef, note string) (model.VoucherSale, error) {
	blank, err := r.GetVariant(ctx, blankVariantID)
	if err != nil {
		return model.VoucherSale{}, fmt.Errorf("varian voucher kosong tidak ditemukan")
	}
	if blank.VariantType != "voucher_blank" {
		return model.VoucherSale{}, fmt.Errorf("varian bukan voucher kosong")
	}
	blankCost := blank.CostPrice.Mul(decimal.NewFromInt(int64(qty)))
	ppobTotal := ppobAmount.Mul(decimal.NewFromInt(int64(qty)))
	totalCost := blankCost.Add(ppobTotal)
	sellTotal := sellAmount.Mul(decimal.NewFromInt(int64(qty)))
	margin := sellTotal.Sub(totalCost)

	groupID := uuid.New().String()
	saleID := uuid.New().String()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	defer tx.Rollback(ctx)

	if err := r.AdjustStockTx(ctx, tx, blankVariantID, branchID, -qty, "sale_act", note, &saleID); err != nil {
		return model.VoucherSale{}, err
	}

	gid := groupID
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: ppobSourceID,
		Direction:       "out",
		ProductType:     model.ProductTypeActVoucherFisik,
		Amount:          ppobTotal,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            note,
		SourceMenu:      model.SourceMenuJualStok,
	}, &gid); err != nil {
		return model.VoucherSale{}, err
	}
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypeActVoucherFisik,
		Amount:          sellTotal,
		Fee:             margin,
		ExternalRef:     externalRef,
		Note:            note,
		SourceMenu:      model.SourceMenuJualStok,
	}, &gid); err != nil {
		return model.VoucherSale{}, err
	}

	var sale model.VoucherSale
	err = tx.QueryRow(ctx, `
		INSERT INTO voucher_sales (
			id, sale_group_id, kind, branch_id, profile_id, blank_variant_id,
			ppob_source_id, cash_source_id, qty, blank_cost, ppob_amount, ready_cost,
			total_cost, sell_amount, margin, external_ref, note
		) VALUES ($1, $2, 'act_voucher_fisik', $3, $4, $5, $6, $7, $8, $9, $10, 0, $11, $12, $13, NULLIF($14, ''), NULLIF($15, ''))
		RETURNING id::text, sale_group_id::text, kind::text, blank_cost, ppob_amount, total_cost, sell_amount, margin, qty, created_at
	`, saleID, groupID, branchID, profileID, blankVariantID, ppobSourceID, cashSourceID,
		qty, blankCost, ppobTotal, totalCost, sellTotal, margin, externalRef, note).Scan(
		&sale.ID, &sale.SaleGroupID, &sale.Kind, &sale.BlankCost, &sale.PpobAmount,
		&sale.TotalCost, &sale.SellAmount, &sale.Margin, &sale.Qty, &sale.CreatedAt,
	)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.VoucherSale{}, err
	}
	r.emitTransaction(branchID, "created")
	sale.Note = note
	return sale, nil
}

func (r *Repository) SellVoucherReady(ctx context.Context, branchID, readyVariantID, cashSourceID string,
	sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error) {
	ready, err := r.GetVariant(ctx, readyVariantID)
	if err != nil {
		return model.VoucherSale{}, fmt.Errorf("varian tidak ditemukan")
	}
	if ready.VariantType != "voucher_ready" {
		return model.VoucherSale{}, fmt.Errorf("varian bukan voucher sudah jadi")
	}
	sellTotal := sellAmount.Mul(decimal.NewFromInt(int64(qty)))

	groupID := uuid.New().String()
	saleID := uuid.New().String()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	defer tx.Rollback(ctx)

	readyCost, err := r.ConsumeStockFIFOTx(ctx, tx, readyVariantID, branchID, qty)
	if err != nil {
		return model.VoucherSale{}, err
	}
	margin := sellTotal.Sub(readyCost)

	if err := r.AdjustStockTx(ctx, tx, readyVariantID, branchID, -qty, "sale_ready", note, &saleID); err != nil {
		return model.VoucherSale{}, err
	}

	gid := groupID
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypeVoucherReadySale,
		Amount:          sellTotal,
		Fee:             margin,
		Note:            note,
		SourceMenu:      model.SourceMenuJualStok,
	}, &gid); err != nil {
		return model.VoucherSale{}, err
	}

	var sale model.VoucherSale
	err = tx.QueryRow(ctx, `
		INSERT INTO voucher_sales (
			id, sale_group_id, kind, branch_id, ready_variant_id, cash_source_id,
			qty, blank_cost, ppob_amount, ready_cost, total_cost, sell_amount, margin, note
		) VALUES ($1, $2, 'voucher_ready', $3, $4, $5, $6, 0, 0, $7, $7, $8, $9, NULLIF($10, ''))
		RETURNING id::text, sale_group_id::text, kind::text, ready_cost, total_cost, sell_amount, margin, qty, created_at
	`, saleID, groupID, branchID, readyVariantID, cashSourceID, qty, readyCost, sellTotal, margin, note).Scan(
		&sale.ID, &sale.SaleGroupID, &sale.Kind, &sale.ReadyCost,
		&sale.TotalCost, &sale.SellAmount, &sale.Margin, &sale.Qty, &sale.CreatedAt,
	)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.VoucherSale{}, err
	}
	r.emitTransaction(branchID, "created")
	return sale, nil
}

func (r *Repository) SellAccessory(ctx context.Context, branchID, variantID, cashSourceID string,
	sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error) {
	item, err := r.GetVariant(ctx, variantID)
	if err != nil {
		return model.VoucherSale{}, fmt.Errorf("varian tidak ditemukan")
	}
	if item.VariantType != "accessory" {
		return model.VoucherSale{}, fmt.Errorf("varian bukan aksesoris")
	}
	sellTotal := sellAmount.Mul(decimal.NewFromInt(int64(qty)))

	groupID := uuid.New().String()
	saleID := uuid.New().String()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	defer tx.Rollback(ctx)

	readyCost, err := r.ConsumeStockFIFOTx(ctx, tx, variantID, branchID, qty)
	if err != nil {
		return model.VoucherSale{}, err
	}
	margin := sellTotal.Sub(readyCost)

	if err := r.AdjustStockTx(ctx, tx, variantID, branchID, -qty, "sale_accessory", note, &saleID); err != nil {
		return model.VoucherSale{}, err
	}

	gid := groupID
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypeAccessorySale,
		Amount:          sellTotal,
		Fee:             margin,
		Note:            note,
		SourceMenu:      model.SourceMenuJualStok,
	}, &gid); err != nil {
		return model.VoucherSale{}, err
	}

	var sale model.VoucherSale
	err = tx.QueryRow(ctx, `
		INSERT INTO voucher_sales (
			id, sale_group_id, kind, branch_id, ready_variant_id, cash_source_id,
			qty, blank_cost, ppob_amount, ready_cost, total_cost, sell_amount, margin, note
		) VALUES ($1, $2, 'accessory', $3, $4, $5, $6, 0, 0, $7, $7, $8, $9, NULLIF($10, ''))
		RETURNING id::text, sale_group_id::text, kind::text, ready_cost, total_cost, sell_amount, margin, qty, created_at
	`, saleID, groupID, branchID, variantID, cashSourceID, qty, readyCost, sellTotal, margin, note).Scan(
		&sale.ID, &sale.SaleGroupID, &sale.Kind, &sale.ReadyCost,
		&sale.TotalCost, &sale.SellAmount, &sale.Margin, &sale.Qty, &sale.CreatedAt,
	)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.VoucherSale{}, err
	}
	r.emitTransaction(branchID, "created")
	return sale, nil
}

func (r *Repository) SellFuelRetail(ctx context.Context, branchID, variantID, cashSourceID string,
	sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error) {
	item, err := r.GetVariant(ctx, variantID)
	if err != nil {
		return model.VoucherSale{}, fmt.Errorf("varian tidak ditemukan")
	}
	if item.VariantType != model.VariantTypeFuelRetail {
		return model.VoucherSale{}, fmt.Errorf("varian bukan bensin eceran")
	}
	sellTotal := sellAmount.Mul(decimal.NewFromInt(int64(qty)))

	groupID := uuid.New().String()
	saleID := uuid.New().String()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	defer tx.Rollback(ctx)

	readyCost, err := r.ConsumeStockFIFOTx(ctx, tx, variantID, branchID, qty)
	if err != nil {
		return model.VoucherSale{}, err
	}
	margin := sellTotal.Sub(readyCost)

	if err := r.AdjustStockTx(ctx, tx, variantID, branchID, -qty, "sale_fuel_retail", note, &saleID); err != nil {
		return model.VoucherSale{}, err
	}

	gid := groupID
	if err := r.insertTransactionTx(ctx, tx, model.CreateTransactionInput{
		BranchID:        branchID,
		BalanceSourceID: cashSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypeFuelRetailSale,
		Amount:          sellTotal,
		Fee:             margin,
		Note:            note,
		SourceMenu:      model.SourceMenuJualStok,
	}, &gid); err != nil {
		return model.VoucherSale{}, err
	}

	var sale model.VoucherSale
	err = tx.QueryRow(ctx, `
		INSERT INTO voucher_sales (
			id, sale_group_id, kind, branch_id, ready_variant_id, cash_source_id,
			qty, blank_cost, ppob_amount, ready_cost, total_cost, sell_amount, margin, note
		) VALUES ($1, $2, 'fuel_retail', $3, $4, $5, $6, 0, 0, $7, $7, $8, $9, NULLIF($10, ''))
		RETURNING id::text, sale_group_id::text, kind::text, ready_cost, total_cost, sell_amount, margin, qty, created_at
	`, saleID, groupID, branchID, variantID, cashSourceID, qty, readyCost, sellTotal, margin, note).Scan(
		&sale.ID, &sale.SaleGroupID, &sale.Kind, &sale.ReadyCost,
		&sale.TotalCost, &sale.SellAmount, &sale.Margin, &sale.Qty, &sale.CreatedAt,
	)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return model.VoucherSale{}, err
	}
	r.emitTransaction(branchID, "created")
	return sale, nil
}

func (r *Repository) ListVoucherSales(ctx context.Context, branchID string, limit int) ([]model.VoucherSale, error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	q := `
		SELECT vs.id::text, vs.sale_group_id::text, vs.kind::text,
			vs.blank_cost, vs.ppob_amount, vs.ready_cost, vs.total_cost, vs.sell_amount, vs.margin,
			vs.qty, COALESCE(vs.note, ''), vs.created_at,
			COALESCE(p.name, ''), COALESCE(rv.name, '')
		FROM voucher_sales vs
		LEFT JOIN voucher_activation_profiles p ON p.id = vs.profile_id
		LEFT JOIN product_variants rv ON rv.id = vs.ready_variant_id`
	if branchID != "" {
		q += ` WHERE vs.branch_id = $1`
	}
	q += ` ORDER BY vs.created_at DESC`
	if branchID != "" {
		q += ` LIMIT $2`
		rows, err := r.pool.Query(ctx, q, branchID, limit)
		return scanVoucherSales(rows, err)
	}
	q += ` LIMIT $1`
	rows, err := r.pool.Query(ctx, q, limit)
	return scanVoucherSales(rows, err)
}

func scanVoucherSales(rows pgx.Rows, err error) ([]model.VoucherSale, error) {
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.VoucherSale
	for rows.Next() {
		var s model.VoucherSale
		if err := rows.Scan(&s.ID, &s.SaleGroupID, &s.Kind, &s.BlankCost, &s.PpobAmount, &s.ReadyCost,
			&s.TotalCost, &s.SellAmount, &s.Margin, &s.Qty, &s.Note, &s.CreatedAt, &s.ProfileName, &s.ReadyVariant); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}
