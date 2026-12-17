package repository

import (
	"context"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func TestSaleContextForTransaction_voucherAndConsignment(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL tidak di-set")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()

	repo := New(pool)
	branchID := uuid.NewString()
	sourceID := uuid.NewString()
	groupID := uuid.NewString()
	variantID := uuid.NewString()
	txStockID := uuid.NewString()
	txConsignmentID := uuid.NewString()
	stockID := uuid.NewString()

	if _, err := pool.Exec(ctx, `INSERT INTO branches (id, name) VALUES ($1::uuid, $2)`, branchID, "sale ctx test"); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		c := context.Background()
		_, _ = pool.Exec(c, `DELETE FROM consignment_payables WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(c, `DELETE FROM voucher_sales WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(c, `DELETE FROM transactions WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(c, `DELETE FROM product_variants WHERE id = $1::uuid`, variantID)
		_, _ = pool.Exec(c, `DELETE FROM consignment_stock WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(c, `DELETE FROM balance_sources WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(c, `DELETE FROM branches WHERE id = $1::uuid`, branchID)
	})

	if _, err := pool.Exec(ctx, `INSERT INTO balance_sources (id, branch_id, name, kind) VALUES ($1::uuid, $2::uuid, 'kas', 'cash')`, sourceID, branchID); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `
		INSERT INTO product_variants (id, name, variant_type, cost_price)
		VALUES ($1::uuid, 'Voucher XL Ready', 'voucher_ready', 10000)
	`, variantID); err != nil {
		t.Fatal(err)
	}

	_, err = pool.Exec(ctx, `
		INSERT INTO transactions (
			id, branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee,
			sale_group_id, status, source_menu
		) VALUES ($1::uuid, $2::uuid, 1, $3::uuid, 'in', 'voucher_ready_sale', 15000, 2000, $4::uuid, 'active', 'jual_stok')
	`, txStockID, branchID, sourceID, groupID)
	if err != nil {
		t.Fatal(err)
	}
	_, err = pool.Exec(ctx, `
		INSERT INTO voucher_sales (
			sale_group_id, kind, branch_id, ready_variant_id, cash_source_id, qty,
			blank_cost, ppob_amount, ready_cost, total_cost, sell_amount, margin
		) VALUES ($1::uuid, 'voucher_ready', $2::uuid, $3::uuid, $4::uuid, 2,
			0, 0, 10000, 20000, 15000, 2000)
	`, groupID, branchID, variantID, sourceID)
	if err != nil {
		t.Fatal(err)
	}

	stockCtx, err := repo.SaleContextForTransaction(ctx, branchID, txStockID)
	if err != nil {
		t.Fatal(err)
	}
	if stockCtx == nil || stockCtx.ItemName != "Voucher XL Ready" || stockCtx.Qty != 2 {
		t.Fatalf("voucher context %+v", stockCtx)
	}

	if _, err := pool.Exec(ctx, `
		INSERT INTO consignment_stock (id, branch_id, supplier_name, product_name, qty)
		VALUES ($1::uuid, $2::uuid, 'Toko Budi', 'Kartu perdana', 5)
	`, stockID, branchID); err != nil {
		t.Fatal(err)
	}
	_, err = pool.Exec(ctx, `
		INSERT INTO transactions (
			id, branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee,
			status, source_menu, note
		) VALUES ($1::uuid, $2::uuid, 2, $3::uuid, 'in', 'consignment', 90000, 10000, 'active', 'titip_jual', 'Kartu perdana')
	`, txConsignmentID, branchID, sourceID)
	if err != nil {
		t.Fatal(err)
	}
	_, err = pool.Exec(ctx, `
		INSERT INTO consignment_payables (
			branch_id, supplier_name, item_note, sale_amount, commission, modal_amount,
			status, sale_transaction_id, consignment_stock_id
		) VALUES ($1::uuid, 'Toko Budi', 'Kartu perdana', 100000, 10000, 90000, 'open', $2::uuid, $3::uuid)
	`, branchID, txConsignmentID, stockID)
	if err != nil {
		t.Fatal(err)
	}

	consCtx, err := repo.SaleContextForTransaction(ctx, branchID, txConsignmentID)
	if err != nil {
		t.Fatal(err)
	}
	if consCtx == nil || consCtx.ItemName != "Kartu perdana" || consCtx.SupplierName != "Toko Budi" ||
		consCtx.Kind != model.SaleContextKindConsignmentSale {
		t.Fatalf("consignment context %+v", consCtx)
	}

}