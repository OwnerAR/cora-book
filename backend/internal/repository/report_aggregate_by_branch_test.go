package repository

import (
	"context"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/qora-book/qora-book/backend/internal/reportdate"
	"github.com/shopspring/decimal"
)

func TestReportSummaryByBranchRange_allBranchesAndZeros(t *testing.T) {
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
	var orgID string
	if err := pool.QueryRow(ctx, `SELECT id::text FROM organizations ORDER BY created_at LIMIT 1`).Scan(&orgID); err != nil {
		t.Skip("organisasi belum ada — jalankan migrasi 000023")
	}
	branchWithTx := uuid.NewString()
	branchEmpty := uuid.NewString()
	sourceID := uuid.NewString()
	calendarDay := "2030-02-20"

	for id, name := range map[string]string{
		branchWithTx: "branch with tx " + branchWithTx[:8],
		branchEmpty:  "branch empty " + branchEmpty[:8],
	} {
		if _, err := pool.Exec(ctx, `INSERT INTO branches (id, name, organization_id) VALUES ($1::uuid, $2, $3::uuid)`, id, name, orgID); err != nil {
			t.Fatal(err)
		}
	}
	t.Cleanup(func() {
		cleanupCtx := context.Background()
		for _, id := range []string{branchWithTx, branchEmpty} {
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM transactions WHERE branch_id = $1::uuid`, id)
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM balance_sources WHERE branch_id = $1::uuid`, id)
			_, _ = pool.Exec(cleanupCtx, `DELETE FROM branches WHERE id = $1::uuid`, id)
		}
	})

	if _, err := pool.Exec(ctx, `INSERT INTO balance_sources (id, branch_id, name, kind) VALUES ($1::uuid, $2::uuid, 'kas', 'cash')`, sourceID, branchWithTx); err != nil {
		t.Fatal(err)
	}

	inAmt := decimal.NewFromInt(100_000)
	outAmt := decimal.NewFromInt(40_000)
	fee := decimal.NewFromInt(3_000)

	loc, err := reportdate.ResolveTimezone("Asia/Jakarta")
	if err != nil {
		t.Fatal(err)
	}
	start, end, err := reportdate.CalendarDayBounds(calendarDay, loc)
	if err != nil {
		t.Fatal(err)
	}
	createdAt := start.Add(12 * 60 * 60)

	_, err = pool.Exec(ctx, `
		INSERT INTO transactions (
			branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee, status, created_at
		) VALUES
			($1::uuid, 1, $2::uuid, 'in', 'pulsa', $3, $4, 'active', $5),
			($1::uuid, 2, $2::uuid, 'out', 'pulsa', $6, 0, 'active', $5)
	`, branchWithTx, sourceID, inAmt, fee, createdAt, outAmt)
	if err != nil {
		t.Fatal(err)
	}

	rangeStart := start
	rangeEnd := end.AddDate(0, 0, 1)

	byBranch, err := repo.ReportSummaryByBranchRange(ctx, orgID, rangeStart, rangeEnd)
	if err != nil {
		t.Fatal(err)
	}

	var foundWith, foundEmpty bool
	for _, row := range byBranch {
		if row.BranchID == branchWithTx {
			foundWith = true
			single, err := repo.aggregateReportBetween(ctx, branchWithTx, rangeStart, rangeEnd)
			if err != nil {
				t.Fatal(err)
			}
			if !row.TotalIn.Equal(single.TotalIn) || !row.TotalOut.Equal(single.TotalOut) ||
				!row.TotalFee.Equal(single.TotalFee) || row.TransactionCount != single.TransactionCount {
				t.Fatalf("branch row %+v != aggregate %+v", row, single)
			}
		}
		if row.BranchID == branchEmpty {
			foundEmpty = true
			if !row.TotalIn.IsZero() || !row.TotalOut.IsZero() || !row.TotalFee.IsZero() || row.TransactionCount != 0 {
				t.Fatalf("empty branch should be zeros, got %+v", row)
			}
		}
	}
	if !foundWith || !foundEmpty {
		t.Fatalf("missing branches in result (with=%v empty=%v) count=%d", foundWith, foundEmpty, len(byBranch))
	}
}