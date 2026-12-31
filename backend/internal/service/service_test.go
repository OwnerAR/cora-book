package service

import (
	"context"
	"testing"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type fakeRepo struct{}

func (fakeRepo) ListBalanceSources(context.Context, string) ([]model.BalanceSource, error) {
	return nil, nil
}
func (fakeRepo) ListTransactions(context.Context, string, int) ([]model.Transaction, error) {
	return nil, nil
}
func (fakeRepo) ListTransactionsPaginated(context.Context, string, *time.Time, *time.Time, string, int, int) (model.PaginatedTransactions, error) {
	return model.PaginatedTransactions{Transactions: []model.Transaction{}, Page: 1, Limit: 20, TotalPages: 1}, nil
}
func (fakeRepo) SaleContextForTransaction(context.Context, string, string) (*model.TransactionSaleContext, error) {
	return nil, nil
}

func (fakeRepo) ListTransactionGroup(context.Context, string, string) ([]model.Transaction, error) {
	return nil, nil
}
func (fakeRepo) CreateTransaction(context.Context, model.CreateTransactionInput) (model.Transaction, error) {
	return model.Transaction{}, nil
}
func (fakeRepo) CreateSplitInflowTransaction(
	context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, string, string,
) (model.Transaction, error) {
	return model.Transaction{}, nil
}
func (fakeRepo) BalanceSummaries(context.Context, string) ([]model.BalanceSummary, error) {
	return nil, nil
}
func (fakeRepo) DailyReport(context.Context, string, string) (model.DailyReport, error) {
	return model.DailyReport{}, nil
}
func (fakeRepo) GetReportTimezone(context.Context, string) (string, error) {
	return "Asia/Jakarta", nil
}
func (fakeRepo) BalanceSourceExists(context.Context, string, string) (bool, error) {
	return true, nil
}
func (fakeRepo) ListBalanceSourcesAdmin(context.Context, string) ([]model.BalanceSourceAdmin, error) {
	return nil, nil
}
func (fakeRepo) SetOpeningBalance(context.Context, string, string, decimal.Decimal) error {
	return nil
}
func (fakeRepo) CurrentBalance(context.Context, string, string) (decimal.Decimal, error) {
	return decimal.NewFromInt(1000), nil
}
func (fakeRepo) ListTransactionsInRange(context.Context, string, time.Time, time.Time, int, bool) ([]model.Transaction, error) {
	return nil, nil
}
func (fakeRepo) VoidTransactionGroup(context.Context, string, string, string, string) (model.TransactionCorrectionResult, error) {
	return model.TransactionCorrectionResult{}, nil
}
func (fakeRepo) RefundTransaction(context.Context, string, string, string, decimal.Decimal, string, string) (model.TransactionCorrectionResult, error) {
	return model.TransactionCorrectionResult{}, nil
}
func (fakeRepo) RequestTransactionCorrection(context.Context, string, string, string, string, *decimal.Decimal, string) error {
	return nil
}
func (fakeRepo) ReportSummaryByBranchRange(context.Context, string, time.Time, time.Time) ([]model.ReportSummaryBranch, error) {
	return nil, nil
}

func (fakeRepo) ReportSummaryRange(context.Context, string, time.Time, time.Time) ([]model.ReportSummaryDay, error) {
	return nil, nil
}
func (fakeRepo) ListFeeRecommendations(context.Context, string) ([]model.FeeRecommendation, error) {
	return nil, nil
}
func (fakeRepo) GetBalanceSource(context.Context, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{Kind: "agent"}, nil
}
func (fakeRepo) CreateBalanceSource(context.Context, string, string, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{}, nil
}
func (fakeRepo) UpdateBalanceSource(context.Context, string, string, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{}, nil
}
func (fakeRepo) DeleteBalanceSource(context.Context, string, string) error { return nil }
func (fakeRepo) BalanceSourceHasTransactions(context.Context, string, string) (bool, error) {
	return false, nil
}
func (fakeRepo) BalanceSourceReferencedByInventory(context.Context, string) (bool, error) {
	return false, nil
}
func (fakeRepo) LakupandaiTarikTunai(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) (model.Transaction, error) {
	return model.Transaction{}, nil
}

func (fakeRepo) ProfitLossReport(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func (fakeRepo) ProfitLossReportByOrg(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}
func (fakeRepo) LakupandaiTransfer(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) error {
	return nil
}
func (fakeRepo) ConsignmentSale(context.Context, string, string, string, decimal.Decimal, decimal.Decimal) (model.ConsignmentPayable, error) {
	return model.ConsignmentPayable{}, nil
}
func (fakeRepo) ListConsignmentPayables(context.Context, string, string) ([]model.ConsignmentPayable, error) {
	return nil, nil
}
func (fakeRepo) ConsignmentSettle(context.Context, string, string, string, string) (model.ConsignmentPayable, error) {
	return model.ConsignmentPayable{}, nil
}
func (fakeRepo) ListConsignmentStock(context.Context, string, bool) ([]model.ConsignmentStock, error) {
	return nil, nil
}
func (fakeRepo) ReceiveConsignmentStock(context.Context, string, string, string, string, int) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (fakeRepo) PatchConsignmentStock(context.Context, string, string, int, string) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (fakeRepo) GetConsignmentStock(context.Context, string, string) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (fakeRepo) HasOpenConsignmentPayableForStock(context.Context, string, string) (bool, error) {
	return false, nil
}
func (fakeRepo) DeleteConsignmentStock(context.Context, string, string) error {
	return nil
}
func (fakeRepo) ListReconciliationOverview(context.Context, time.Time, string) ([]model.ReconciliationOverviewRow, error) {
	return nil, nil
}
func (fakeRepo) ListReconciliationBranch(context.Context, string, time.Time) ([]model.ReconciliationAccountRow, error) {
	return nil, nil
}
func (fakeRepo) UpsertReconciliationStated(context.Context, string, time.Time, string, []model.ReconciliationStatedEntry) error {
	return nil
}
func (fakeRepo) ListStockOpnameOverview(context.Context, time.Time, string) ([]model.StockOpnameOverviewRow, error) {
	return nil, nil
}
func (fakeRepo) ListStockOpnameBranch(context.Context, string, time.Time) ([]model.StockOpnameRow, error) {
	return nil, nil
}
func (fakeRepo) UpsertStockOpnameStated(context.Context, string, time.Time, string, []model.StockOpnameStatedEntry) error {
	return nil
}
func (fakeRepo) SetTargetStockQty(context.Context, string, string, int, string) error {
	return nil
}
func (fakeRepo) ListNotifications(context.Context, string) (model.NotificationList, error) {
	return model.NotificationList{Notifications: []model.Notification{}}, nil
}
func (fakeRepo) UnreadNotificationCount(context.Context, string) (int, error) { return 0, nil }
func (fakeRepo) MarkNotificationRead(context.Context, string, string) error { return nil }
func (fakeRepo) MarkAllNotificationsRead(context.Context, string) error     { return nil }
func (fakeRepo) ListBranchLoans(context.Context, string, string) ([]model.BranchLoan, error) {
	return nil, nil
}
func (fakeRepo) DisburseBranchLoan(context.Context, model.BranchLoanDisburseInput) (model.BranchLoan, error) {
	return model.BranchLoan{}, nil
}
func (fakeRepo) SettleBranchLoan(context.Context, string, string, string, string) (model.BranchLoan, error) {
	return model.BranchLoan{}, nil
}

func TestCreateTransactionValidation(t *testing.T) {
	svc := New(fakeRepo{})
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "branch-1", OrganizationID: "org-1"})

	_, err := svc.CreateTransaction(ctx, model.CreateTransactionInput{
		Direction:   "sideways",
		ProductType: "pulsa",
		Amount:      decimal.NewFromInt(1000),
	})
	if err == nil {
		t.Fatal("expected direction error")
	}

	_, err = svc.CreateTransaction(ctx, model.CreateTransactionInput{
		Direction:   "in",
		ProductType: "",
		Amount:      decimal.NewFromInt(1000),
	})
	if err == nil {
		t.Fatal("expected product type error")
	}
}
