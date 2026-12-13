package repository

import (
	"context"
	"fmt"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestVoidTransactionGroup_restoresStockAfterClosingRows(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL tidak di-set — lewati tes integrasi pembatalan")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	defer pool.Close()

	for _, withStock := range []bool{false, true} {
		name := "without stock"
		if withStock {
			name = "with stock"
		}
		t.Run(name, func(t *testing.T) {
			branchID, anchorID, variantID := createVoidTestFixture(t, ctx, pool, withStock)

			result, err := New(pool).VoidTransactionGroup(ctx, branchID, anchorID, "", "test cancellation")
			if err != nil {
				t.Fatalf("void transaction group: %v", err)
			}
			if len(result.Voided) != 2 {
				t.Fatalf("voided transactions: got %d, want 2", len(result.Voided))
			}

			var active int
			err = pool.QueryRow(ctx, `
				SELECT COUNT(*) FROM transactions
				WHERE branch_id = $1::uuid AND status = 'active'
			`, branchID).Scan(&active)
			if err != nil {
				t.Fatalf("count active transactions: %v", err)
			}
			if active != 0 {
				t.Fatalf("active transactions after void: got %d, want 0", active)
			}

			if withStock {
				var qty int
				err := pool.QueryRow(ctx, `
					SELECT qty FROM stock_levels WHERE branch_id = $1::uuid AND variant_id = $2::uuid
				`, branchID, variantID).Scan(&qty)
				if err != nil {
					t.Fatalf("read restored stock: %v", err)
				}
				if qty != 1 {
					t.Fatalf("restored stock quantity: got %d, want 1", qty)
				}
				var unvoidedSales int
				err = pool.QueryRow(ctx, `
					SELECT COUNT(*) FROM voucher_sales
					WHERE branch_id = $1::uuid AND voided_at IS NULL
				`, branchID).Scan(&unvoidedSales)
				if err != nil {
					t.Fatalf("count unvoided sales: %v", err)
				}
				if unvoidedSales != 0 {
					t.Fatalf("unvoided sales after cancellation: got %d, want 0", unvoidedSales)
				}
			}
		})
	}
}

func createVoidTestFixture(t *testing.T, ctx context.Context, pool *pgxpool.Pool, withStock bool) (branchID, anchorID, variantID string) {
	t.Helper()

	branchID = uuid.NewString()
	sourceID := uuid.NewString()
	groupID := uuid.NewString()
	branchName := fmt.Sprintf("void test %s", branchID)
	if _, err := pool.Exec(ctx, `INSERT INTO branches (id, name) VALUES ($1::uuid, $2)`, branchID, branchName); err != nil {
		t.Fatalf("create test branch: %v", err)
	}
	t.Cleanup(func() {
		cleanupCtx := context.Background()
		cleanup := func(description, query string, args ...any) {
			if _, err := pool.Exec(cleanupCtx, query, args...); err != nil {
				t.Errorf("cleanup %s: %v", description, err)
			}
		}
		cleanup("voucher sales", `DELETE FROM voucher_sales WHERE branch_id = $1::uuid`, branchID)
		cleanup("transactions", `DELETE FROM transactions WHERE branch_id = $1::uuid`, branchID)
		cleanup("stock movements", `DELETE FROM stock_movements WHERE branch_id = $1::uuid`, branchID)
		cleanup("stock batches", `DELETE FROM stock_batches WHERE branch_id = $1::uuid`, branchID)
		cleanup("stock levels", `DELETE FROM stock_levels WHERE branch_id = $1::uuid`, branchID)
		if variantID != "" {
			cleanup("product variant", `DELETE FROM product_variants WHERE id = $1::uuid`, variantID)
		}
		cleanup("balance source", `DELETE FROM balance_sources WHERE id = $1::uuid`, sourceID)
		cleanup("branch", `DELETE FROM branches WHERE id = $1::uuid`, branchID)
	})

	if _, err := pool.Exec(ctx, `
		INSERT INTO balance_sources (id, branch_id, name, kind)
		VALUES ($1::uuid, $2::uuid, $3, 'cash')
	`, sourceID, branchID, "test source "+branchID); err != nil {
		t.Fatalf("create test balance source: %v", err)
	}
	if withStock {
		variantID = uuid.NewString()
		if _, err := pool.Exec(ctx, `
			INSERT INTO product_variants (id, name, variant_type, cost_price)
			VALUES ($1::uuid, $2, 'voucher_ready', 100)
		`, variantID, "test variant "+variantID); err != nil {
			t.Fatalf("create test product variant: %v", err)
		}
	}

	for seq := int64(1); seq <= 2; seq++ {
		var id string
		err := pool.QueryRow(ctx, `
			INSERT INTO transactions (
				branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee, sale_group_id
			) VALUES ($1::uuid, $2, $3::uuid, 'out', 'ppob', 100, 0, $4::uuid)
			RETURNING id::text
		`, branchID, seq, sourceID, groupID).Scan(&id)
		if err != nil {
			t.Fatalf("create test transaction: %v", err)
		}
		if seq == 1 {
			anchorID = id
		}
	}

	if withStock {
		_, err := pool.Exec(ctx, `
			INSERT INTO voucher_sales (
				sale_group_id, kind, branch_id, ready_variant_id, cash_source_id, qty,
				total_cost, sell_amount, margin
			) VALUES ($1::uuid, 'voucher_ready', $2::uuid, $3::uuid, $4::uuid, 1, 100, 120, 20)
		`, groupID, branchID, variantID, sourceID)
		if err != nil {
			t.Fatalf("create test voucher sale: %v", err)
		}
	}

	return branchID, anchorID, variantID
}
