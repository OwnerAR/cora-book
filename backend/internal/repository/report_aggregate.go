package repository

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/reportdate"
	"github.com/shopspring/decimal"
)

const reportProductFilter = `product_type NOT IN ('penyesuaian_saldo', 'saldo_awal')`

func reportDayExpr(tz string) string {
	// tz validated via time.LoadLocation before use
	return `to_char((t.created_at AT TIME ZONE '` + tz + `')::date, 'YYYY-MM-DD')`
}

type reportTotals struct {
	TotalIn            decimal.Decimal
	TotalOut           decimal.Decimal
	TotalFee           decimal.Decimal
	TransactionCount   int
	AdjustmentCount    int
}

func (r *Repository) scanReportTotals(row pgx.Row) (reportTotals, error) {
	var t reportTotals
	err := row.Scan(&t.TotalIn, &t.TotalOut, &t.TotalFee, &t.TransactionCount, &t.AdjustmentCount)
	return t, err
}

func (r *Repository) aggregateReportBetween(
	ctx context.Context, branchID string, start, end time.Time,
) (reportTotals, error) {
	row := r.pool.QueryRow(ctx, `
		SELECT
			COALESCE(SUM(CASE WHEN direction = 'in' AND `+reportProductFilter+` THEN amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN direction = 'out' AND `+reportProductFilter+` THEN amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN `+reportProductFilter+` THEN fee ELSE 0 END), 0),
			COUNT(*) FILTER (WHERE `+reportProductFilter+`),
			COUNT(*) FILTER (WHERE product_type IN ('penyesuaian_saldo', 'saldo_awal'))
		FROM transactions
		WHERE branch_id = $1::uuid AND status = 'active'
			AND created_at >= $2 AND created_at < $3
	`, branchID, start, end)
	return r.scanReportTotals(row)
}

func (r *Repository) DailyReport(ctx context.Context, branchID string, calendarDay string) (model.DailyReport, error) {
	orgID, err := r.OrganizationIDForBranch(ctx, branchID)
	if err != nil {
		return model.DailyReport{}, err
	}
	tz, err := r.GetReportTimezone(ctx, orgID)
	if err != nil {
		return model.DailyReport{}, err
	}
	loc, err := reportdate.ResolveTimezone(tz)
	if err != nil {
		return model.DailyReport{}, err
	}
	start, end, err := reportdate.CalendarDayBounds(calendarDay, loc)
	if err != nil {
		return model.DailyReport{}, err
	}
	totals, err := r.aggregateReportBetween(ctx, branchID, start, end)
	if err != nil {
		return model.DailyReport{}, err
	}
	return model.DailyReport{
		Date:               calendarDay,
		TotalIn:            totals.TotalIn,
		TotalOut:           totals.TotalOut,
		TotalFee:           totals.TotalFee,
		TransactionCount:   totals.TransactionCount,
		AdjustmentCount:    totals.AdjustmentCount,
	}, nil
}

func (r *Repository) ReportSummaryRange(ctx context.Context, branchID string, rangeStart, rangeEnd time.Time) ([]model.ReportSummaryDay, error) {
	orgID, err := r.OrganizationIDForBranch(ctx, branchID)
	if err != nil {
		return nil, err
	}
	tz, err := r.GetReportTimezone(ctx, orgID)
	if err != nil {
		return nil, err
	}
	if _, err := reportdate.ResolveTimezone(tz); err != nil {
		return nil, err
	}
	dayExpr := reportDayExpr(tz)
	rows, err := r.pool.Query(ctx, `
		SELECT
			`+dayExpr+` AS day,
			COALESCE(SUM(CASE WHEN t.direction = 'in' AND t.`+reportProductFilter+` THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.direction = 'out' AND t.`+reportProductFilter+` THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.`+reportProductFilter+` THEN t.fee ELSE 0 END), 0),
			COUNT(t.id) FILTER (WHERE t.`+reportProductFilter+`)
		FROM transactions t
		WHERE t.branch_id = $1::uuid AND t.status = 'active'
			AND t.created_at >= $2 AND t.created_at < $3
		GROUP BY 1
		ORDER BY 1
	`, branchID, rangeStart, rangeEnd)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	byDay := make(map[string]model.ReportSummaryDay)
	for rows.Next() {
		var s model.ReportSummaryDay
		if err := rows.Scan(&s.Date, &s.TotalIn, &s.TotalOut, &s.TotalFee, &s.TransactionCount); err != nil {
			return nil, err
		}
		byDay[s.Date] = s
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	loc, _ := reportdate.ResolveTimezone(tz)
	var out []model.ReportSummaryDay
	for d := rangeStart; d.Before(rangeEnd); d = d.Add(24 * time.Hour) {
		key := d.In(loc).Format("2006-01-02")
		if s, ok := byDay[key]; ok {
			out = append(out, s)
		} else {
			out = append(out, model.ReportSummaryDay{Date: key})
		}
	}
	return out, nil
}

func (r *Repository) ReportSummaryByBranchRange(
	ctx context.Context, organizationID string, rangeStart, rangeEnd time.Time,
) ([]model.ReportSummaryBranch, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT
			b.id::text,
			b.name,
			COALESCE(SUM(CASE WHEN t.direction = 'in' AND t.`+reportProductFilter+` THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.direction = 'out' AND t.`+reportProductFilter+` THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.`+reportProductFilter+` THEN t.fee ELSE 0 END), 0),
			COUNT(t.id) FILTER (WHERE t.`+reportProductFilter+`)::int
		FROM branches b
		LEFT JOIN transactions t
			ON t.branch_id = b.id
			AND t.status = 'active'
			AND t.created_at >= $1 AND t.created_at < $2
		WHERE b.organization_id = $3::uuid
		GROUP BY b.id, b.name
		ORDER BY b.name
	`, rangeStart, rangeEnd, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.ReportSummaryBranch
	for rows.Next() {
		var s model.ReportSummaryBranch
		if err := rows.Scan(
			&s.BranchID, &s.BranchName,
			&s.TotalIn, &s.TotalOut, &s.TotalFee, &s.TransactionCount,
		); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}