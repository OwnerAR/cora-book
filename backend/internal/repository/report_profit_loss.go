package repository

import (
	"context"
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) ProfitLossReport(ctx context.Context, branchID string, from, to time.Time) (model.ProfitLossReport, error) {
	return r.profitLossReport(ctx, branchID, "", from, to)
}

func (r *Repository) ProfitLossReportByOrg(ctx context.Context, organizationID string, from, to time.Time) (model.ProfitLossReport, error) {
	return r.profitLossReport(ctx, "", organizationID, from, to)
}

func (r *Repository) profitLossReport(ctx context.Context, branchID, orgID string, from, to time.Time) (model.ProfitLossReport, error) {
	report := model.ProfitLossReport{
		PeriodStart: from.Format("2006-01-02"),
		PeriodEnd:   to.Format("2006-01-02"),
		ByProduct:   []model.ProfitLossByProduct{},
		ByDay:       []model.ProfitLossDay{},
		ByBranch:    []model.ProfitLossBranch{},
	}

	// Revenue: sum amount dari transactions in (non-adjustment, active)
	revenueQuery := `
		SELECT COALESCE(SUM(t.amount), 0), COUNT(*)
		FROM transactions t
		WHERE t.status = 'active' AND t.direction = 'in'
		  AND t.product_type NOT IN ('penyesuaian_saldo','saldo_awal','koreksi_batal','koreksi_refund')
		  AND t.created_at >= $1 AND t.created_at < $2
	`
	args := []any{from, to}
	if branchID != "" {
		revenueQuery += " AND t.branch_id = $3::uuid"
		args = append(args, branchID)
	} else if orgID != "" {
		revenueQuery += " AND t.branch_id IN (SELECT id FROM branches WHERE organization_id = $3::uuid)"
		args = append(args, orgID)
	}

	var revenue decimal.Decimal
	var revenueCount int
	err := r.pool.QueryRow(ctx, revenueQuery, args...).Scan(&revenue, &revenueCount)
	if err != nil {
		return report, err
	}
	report.Revenue = revenue

	// COGS dari voucher_sales (ready_cost + total_cost untuk act)
	cogsQuery := `
		SELECT COALESCE(SUM(vs.ready_cost), 0) + COALESCE(SUM(vs.total_cost) FILTER (WHERE vs.kind = 'act_voucher_fisik'), 0)
		FROM voucher_sales vs
		JOIN transactions t ON t.sale_group_id = vs.sale_group_id AND t.direction = 'in'
		WHERE t.status = 'active' AND t.created_at >= $1 AND t.created_at < $2
	`
	cogsArgs := []any{from, to}
	if branchID != "" {
		cogsQuery += " AND vs.branch_id = $3::uuid"
		cogsArgs = append(cogsArgs, branchID)
	} else if orgID != "" {
		cogsQuery += " AND vs.branch_id IN (SELECT id FROM branches WHERE organization_id = $3::uuid)"
		cogsArgs = append(cogsArgs, orgID)
	}

	var cogs decimal.Decimal
	err = r.pool.QueryRow(ctx, cogsQuery, cogsArgs...).Scan(&cogs)
	if err != nil {
		return report, err
	}
	report.COGS = cogs

	// Operating Expense: transaksi out yang bukan beli stok dan bukan HPP terkait penjualan
	opexQuery := `
		SELECT COALESCE(SUM(t.amount + t.fee), 0)
		FROM transactions t
		WHERE t.status = 'active' AND t.direction = 'out'
		  AND t.product_type NOT IN ('fuel_purchase', 'penyesuaian_saldo', 'saldo_awal')
		  AND t.created_at >= $1 AND t.created_at < $2
	`
	opexArgs := []any{from, to}
	if branchID != "" {
		opexQuery += " AND t.branch_id = $3::uuid"
		opexArgs = append(opexArgs, branchID)
	} else if orgID != "" {
		opexQuery += " AND t.branch_id IN (SELECT id FROM branches WHERE organization_id = $3::uuid)"
		opexArgs = append(opexArgs, orgID)
	}

	var opex decimal.Decimal
	err = r.pool.QueryRow(ctx, opexQuery, opexArgs...).Scan(&opex)
	if err != nil {
		return report, err
	}
	report.OperatingExpense = opex

	report.GrossProfit = report.Revenue.Sub(report.COGS)
	report.NetProfit = report.GrossProfit.Sub(report.OperatingExpense)

	// ByProduct
	byProdQuery := `
		SELECT t.product_type, COALESCE(SUM(t.amount),0), COUNT(*)
		FROM transactions t
		WHERE t.status = 'active' AND t.direction = 'in'
		  AND t.product_type NOT IN ('penyesuaian_saldo','saldo_awal','koreksi_batal','koreksi_refund')
		  AND t.created_at >= $1 AND t.created_at < $2
	`
	byProdArgs := []any{from, to}
	if branchID != "" {
		byProdQuery += " AND t.branch_id = $3::uuid"
		byProdArgs = append(byProdArgs, branchID)
	} else if orgID != "" {
		byProdQuery += " AND t.branch_id IN (SELECT id FROM branches WHERE organization_id = $3::uuid)"
		byProdArgs = append(byProdArgs, orgID)
	}
	byProdQuery += " GROUP BY t.product_type ORDER BY t.product_type"

	rows, err := r.pool.Query(ctx, byProdQuery, byProdArgs...)
	if err != nil {
		return report, err
	}
	defer rows.Close()
	for rows.Next() {
		var bp model.ProfitLossByProduct
		var cnt int
		if err := rows.Scan(&bp.ProductType, &bp.Revenue, &cnt); err != nil {
			return report, err
		}
		bp.Count = cnt
		bp.COGS = decimal.Zero
		bp.GrossProfit = bp.Revenue
		report.ByProduct = append(report.ByProduct, bp)
	}

	// ByDay
	byDayQuery := `
		SELECT DATE(t.created_at AT TIME ZONE 'Asia/Jakarta') AS d,
		       COALESCE(SUM(t.amount),0)
		FROM transactions t
		WHERE t.status = 'active' AND t.direction = 'in'
		  AND t.product_type NOT IN ('penyesuaian_saldo','saldo_awal','koreksi_batal','koreksi_refund')
		  AND t.created_at >= $1 AND t.created_at < $2
	`
	byDayArgs := []any{from, to}
	if branchID != "" {
		byDayQuery += " AND t.branch_id = $3::uuid"
		byDayArgs = append(byDayArgs, branchID)
	} else if orgID != "" {
		byDayQuery += " AND t.branch_id IN (SELECT id FROM branches WHERE organization_id = $3::uuid)"
		byDayArgs = append(byDayArgs, orgID)
	}
	byDayQuery += " GROUP BY d ORDER BY d"

	dayRows, err := r.pool.Query(ctx, byDayQuery, byDayArgs...)
	if err != nil {
		return report, err
	}
	defer dayRows.Close()
	for dayRows.Next() {
		var pd model.ProfitLossDay
		var d time.Time
		if err := dayRows.Scan(&d, &pd.Revenue); err != nil {
			return report, err
		}
		pd.Date = d.Format("2006-01-02")
		pd.COGS = decimal.Zero
		pd.GrossProfit = pd.Revenue
		report.ByDay = append(report.ByDay, pd)
	}

	// ByBranch (org-level only)
	if orgID != "" {
		byBranchQuery := `
			SELECT b.id::text, b.name,
			       COALESCE(SUM(t.amount) FILTER (WHERE t.direction='in' AND t.status='active'
			         AND t.product_type NOT IN ('penyesuaian_saldo','saldo_awal','koreksi_batal','koreksi_refund')),0) AS revenue
			FROM branches b
			LEFT JOIN transactions t ON t.branch_id = b.id AND t.created_at >= $1 AND t.created_at < $2
			WHERE b.organization_id = $3::uuid
			GROUP BY b.id, b.name
			ORDER BY b.name
		`
		branchRows, err := r.pool.Query(ctx, byBranchQuery, from, to, orgID)
		if err != nil {
			return report, err
		}
		defer branchRows.Close()
		for branchRows.Next() {
			var pb model.ProfitLossBranch
			if err := branchRows.Scan(&pb.BranchID, &pb.BranchName, &pb.Revenue); err != nil {
				return report, err
			}
			pb.COGS = decimal.Zero
			pb.GrossProfit = pb.Revenue
			pb.NetProfit = pb.GrossProfit
			report.ByBranch = append(report.ByBranch, pb)
		}
	}

	return report, nil
}
