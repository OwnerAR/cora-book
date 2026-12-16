package repository

import (
	"context"
	"fmt"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/shopspring/decimal"
)

func TestComputeFifoTotalCost_multiBatch(t *testing.T) {
	rows := []fifoBatchRow{
		{qtyRemaining: 2, unitCost: decimal.NewFromInt(500)},
		{qtyRemaining: 5, unitCost: decimal.NewFromInt(600)},
	}
	total, err := computeFifoTotalCost(rows, 3)
	if err != nil {
		t.Fatal(err)
	}
	// 2*500 + 1*600 = 1600
	want := decimal.NewFromInt(1600)
	if !total.Equal(want) {
		t.Fatalf("got %s want %s", total, want)
	}
}

func TestComputeFifoTotalCost_insufficient(t *testing.T) {
	rows := []fifoBatchRow{{qtyRemaining: 1, unitCost: decimal.NewFromInt(100)}}
	_, err := computeFifoTotalCost(rows, 2)
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestInsertStockBatchTx_emptyNote_integration(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL tidak di-set — lewati tes integrasi batch note")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	defer pool.Close()

	branchID := uuid.NewString()
	variantID := uuid.NewString()
	branchName := fmt.Sprintf("batch note test %s", branchID)
	if _, err := pool.Exec(ctx, `INSERT INTO branches (id, name) VALUES ($1::uuid, $2)`, branchID, branchName); err != nil {
		t.Fatalf("branch: %v", err)
	}
	if _, err := pool.Exec(ctx, `
		INSERT INTO product_variants (id, name, variant_type, cost_price)
		VALUES ($1::uuid, $2, 'fuel_retail', 0)
	`, variantID, "bensin test "+variantID); err != nil {
		t.Fatalf("variant: %v", err)
	}
	t.Cleanup(func() {
		cleanupCtx := context.Background()
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM stock_batches WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM product_variants WHERE id = $1::uuid`, variantID)
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM branches WHERE id = $1::uuid`, branchID)
	})

	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback(ctx)

	repo := &Repository{pool: pool}
	if err := repo.insertStockBatchTx(ctx, tx, variantID, branchID, 5, decimal.NewFromInt(10000), ""); err != nil {
		t.Fatalf("insert batch empty note: %v", err)
	}
	if err := tx.Commit(ctx); err != nil {
		t.Fatal(err)
	}

	var note string
	err = pool.QueryRow(ctx, `
		SELECT note FROM stock_batches
		WHERE variant_id = $1::uuid AND branch_id = $2::uuid
	`, variantID, branchID).Scan(&note)
	if err != nil {
		t.Fatalf("read note: %v", err)
	}
	if note != "" {
		t.Fatalf("note: got %q, want empty string", note)
	}
}