package repository

import (
	"context"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *Repository) SaleContextForTransaction(
	ctx context.Context, branchID, transactionID string,
) (*model.TransactionSaleContext, error) {
	var sourceMenu, productType, direction string
	var saleGroupID *string
	err := r.pool.QueryRow(ctx, `
		SELECT COALESCE(source_menu, ''), product_type, direction::text, sale_group_id
		FROM transactions
		WHERE id = $1::uuid AND branch_id = $2::uuid
	`, transactionID, branchID).Scan(&sourceMenu, &productType, &direction, &saleGroupID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	if sourceMenu == model.SourceMenuJualStok && saleGroupID != nil && strings.TrimSpace(*saleGroupID) != "" {
		if sc, ok, err := r.voucherSaleContext(ctx, branchID, *saleGroupID); err != nil {
			return nil, err
		} else if ok {
			return sc, nil
		}
	}

	if productType == "consignment" && sourceMenu == model.SourceMenuTitipJual {
		return r.consignmentSaleContext(ctx, branchID, transactionID)
	}

	return nil, nil
}

func (r *Repository) voucherSaleContext(
	ctx context.Context, branchID, saleGroupID string,
) (*model.TransactionSaleContext, bool, error) {
	var kind string
	var qty int
	var readyName, blankName, profileName, note string
	err := r.pool.QueryRow(ctx, `
		SELECT vs.kind::text, vs.qty,
			COALESCE(rv.name, ''), COALESCE(bv.name, ''), COALESCE(p.name, ''), COALESCE(vs.note, '')
		FROM voucher_sales vs
		LEFT JOIN product_variants rv ON rv.id = vs.ready_variant_id
		LEFT JOIN product_variants bv ON bv.id = vs.blank_variant_id
		LEFT JOIN voucher_activation_profiles p ON p.id = vs.profile_id
		WHERE vs.branch_id = $1::uuid AND vs.sale_group_id = $2::uuid
	`, branchID, saleGroupID).Scan(&kind, &qty, &readyName, &blankName, &profileName, &note)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, false, nil
	}
	if err != nil {
		return nil, false, err
	}

	itemName := strings.TrimSpace(readyName)
	if itemName == "" {
		itemName = strings.TrimSpace(blankName)
	}
	if itemName == "" {
		itemName = strings.TrimSpace(profileName)
	}
	if itemName == "" {
		itemName = strings.TrimSpace(note)
	}

	sc := &model.TransactionSaleContext{
		Kind:    kind,
		ItemName: itemName,
		Qty:     qty,
	}
	if kind == "act_voucher_fisik" && profileName != "" {
		sc.ProfileName = profileName
	}
	return sc, true, nil
}

func (r *Repository) consignmentSaleContext(
	ctx context.Context, branchID, transactionID string,
) (*model.TransactionSaleContext, error) {
	var supplier, item string
	var kind string
	err := r.pool.QueryRow(ctx, `
		SELECT supplier_name, item_note,
			CASE
				WHEN sale_transaction_id = $2::uuid THEN 'consignment_sale'
				ELSE 'consignment_settle'
			END
		FROM consignment_payables
		WHERE branch_id = $1::uuid
			AND (sale_transaction_id = $2::uuid OR settlement_transaction_id = $2::uuid)
		LIMIT 1
	`, branchID, transactionID).
		Scan(&supplier, &item, &kind)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	item = strings.TrimSpace(item)
	if item == "" {
		item = strings.TrimSpace(supplier)
	}
	return &model.TransactionSaleContext{
		Kind:         kind,
		ItemName:     item,
		SupplierName: strings.TrimSpace(supplier),
		Qty:          1,
	}, nil
}