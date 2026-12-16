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

func TestDailyReport_matchesSummaryDay_feeFromMargin(t *testing.T) {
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
	calendarDay := "2030-01-15"

	if _, err := pool.Exec(ctx, `INSERT INTO branches (id, name) VALUES ($1::uuid, $2)`, branchID, "report test "+branchID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		cleanupCtx := context.Background()
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM transactions WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM balance_sources WHERE branch_id = $1::uuid`, branchID)
		_, _ = pool.Exec(cleanupCtx, `DELETE FROM branches WHERE id = $1::uuid`, branchID)
	})

	if _, err := pool.Exec(ctx, `INSERT INTO balance_sources (id, branch_id, name, kind) VALUES ($1::uuid, $2::uuid, 'kas', 'cash')`, sourceID, branchID); err != nil {
		t.Fatal(err)
	}

	margin := decimal.NewFromInt(5000)
	sell := decimal.NewFromInt(55000)
	loc, err := reportdate.ResolveTimezone("Asia/Jakarta")
	if err != nil {
		t.Fatal(err)
	}
	start, _, err := reportdate.CalendarDayBounds(calendarDay, loc)
	if err != nil {
		t.Fatal(err)
	}
	createdAt := start.Add(10 * 60 * 60) // mid-day Jakarta

	_, err = pool.Exec(ctx, `
		INSERT INTO transactions (
			branch_id, txn_seq, balance_source_id, direction, product_type, amount, fee,
			sale_group_id, status, created_at
		) VALUES ($1::uuid, 1, $2::uuid, 'in', 'fuel_retail', $3, $4, $5::uuid, 'active', $6)
	`, branchID, sourceID, sell, margin, groupID, createdAt)
	if err != nil {
		t.Fatal(err)
	}

	daily, err := repo.DailyReport(ctx, branchID, calendarDay)
	if err != nil {
		t.Fatal(err)
	}
	if !daily.TotalFee.Equal(margin) {
		t.Fatalf("daily totalFee %s want %s", daily.TotalFee, margin)
	}

	_, end, err := reportdate.CalendarDayBounds(calendarDay, loc)
	if err != nil {
		t.Fatal(err)
	}
	summary, err := repo.ReportSummaryRange(ctx, branchID, start, end)
	if err != nil {
		t.Fatal(err)
	}
	if len(summary) != 1 {
		t.Fatalf("summary days %d", len(summary))
	}
	if !summary[0].TotalFee.Equal(daily.TotalFee) || summary[0].Date != daily.Date {
		t.Fatalf("summary %+v != daily %+v", summary[0], daily)
	}
}