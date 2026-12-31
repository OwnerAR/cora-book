package service

import (
	"context"
	"fmt"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type Repository interface {
	ListBalanceSources(ctx context.Context, branchID string) ([]model.BalanceSource, error)
	ListTransactions(ctx context.Context, branchID string, limit int) ([]model.Transaction, error)
	ListTransactionsPaginated(ctx context.Context, branchID string, from, to *time.Time, search string, page, limit int) (model.PaginatedTransactions, error)
	ListTransactionGroup(ctx context.Context, branchID, transactionID string) ([]model.Transaction, error)
	SaleContextForTransaction(ctx context.Context, branchID, transactionID string) (*model.TransactionSaleContext, error)
	CreateTransaction(ctx context.Context, in model.CreateTransactionInput) (model.Transaction, error)
	CreateSplitInflowTransaction(ctx context.Context, branchID, modalSourceID, inflowSourceID, productType string, buyAmount, fee decimal.Decimal, externalRef, note string) (model.Transaction, error)
	BalanceSummaries(ctx context.Context, branchID string) ([]model.BalanceSummary, error)
	DailyReport(ctx context.Context, branchID string, calendarDay string) (model.DailyReport, error)
	GetReportTimezone(ctx context.Context, organizationID string) (string, error)
	BalanceSourceExists(ctx context.Context, branchID, id string) (bool, error)
	ListBalanceSourcesAdmin(ctx context.Context, branchID string) ([]model.BalanceSourceAdmin, error)
	SetOpeningBalance(ctx context.Context, branchID, id string, amount decimal.Decimal) error
	CurrentBalance(ctx context.Context, branchID, sourceID string) (decimal.Decimal, error)
	ListTransactionsInRange(ctx context.Context, branchID string, from, to time.Time, limit int, includeVoided bool) ([]model.Transaction, error)
	ReportSummaryRange(ctx context.Context, branchID string, from, to time.Time) ([]model.ReportSummaryDay, error)
	ReportSummaryByBranchRange(ctx context.Context, organizationID string, from, to time.Time) ([]model.ReportSummaryBranch, error)
	ListFeeRecommendations(ctx context.Context, organizationID string) ([]model.FeeRecommendation, error)
	GetBalanceSource(ctx context.Context, branchID, id string) (model.BalanceSource, error)
	CreateBalanceSource(ctx context.Context, branchID, name, kind, provider string) (model.BalanceSource, error)
	UpdateBalanceSource(ctx context.Context, branchID, id, name, provider string) (model.BalanceSource, error)
	DeleteBalanceSource(ctx context.Context, branchID, id string) error
	BalanceSourceHasTransactions(ctx context.Context, branchID, id string) (bool, error)
	BalanceSourceReferencedByInventory(ctx context.Context, id string) (bool, error)
	LakupandaiTarikTunai(ctx context.Context, branchID, lakupandaiSourceID, adminCashSourceID, commissionSourceID string, amount, fee, adminFee decimal.Decimal, externalRef, note string) (model.Transaction, error)
	LakupandaiTransfer(ctx context.Context, branchID, bankSourceID, lakupandaiSourceID, adminCashSourceID string, amount, commission, adminFee decimal.Decimal, externalRef, note string) error
	ConsignmentSale(ctx context.Context, branchID, stockID, cashSourceID string, saleAmount, commission decimal.Decimal) (model.ConsignmentPayable, error)
	ListConsignmentPayables(ctx context.Context, branchID, status string) ([]model.ConsignmentPayable, error)
	ConsignmentSettle(ctx context.Context, branchID, payableID, cashSourceID, note string) (model.ConsignmentPayable, error)
	ListConsignmentStock(ctx context.Context, branchID string, includeZero bool) ([]model.ConsignmentStock, error)
	ReceiveConsignmentStock(ctx context.Context, branchID, supplierName, productName, note string, qty int) (model.ConsignmentStock, error)
	PatchConsignmentStock(ctx context.Context, branchID, id string, qty int, note string) (model.ConsignmentStock, error)
	GetConsignmentStock(ctx context.Context, branchID, id string) (model.ConsignmentStock, error)
	HasOpenConsignmentPayableForStock(ctx context.Context, branchID, stockID string) (bool, error)
	DeleteConsignmentStock(ctx context.Context, branchID, stockID string) error
	ListBranchLoans(ctx context.Context, status, branchID string) ([]model.BranchLoan, error)
	DisburseBranchLoan(ctx context.Context, in model.BranchLoanDisburseInput) (model.BranchLoan, error)
	SettleBranchLoan(ctx context.Context, loanID, borrowerBalanceSourceID, externalRef, note string) (model.BranchLoan, error)
	VoidTransactionGroup(ctx context.Context, branchID, anchorID, userID, reason string) (model.TransactionCorrectionResult, error)
	RefundTransaction(ctx context.Context, branchID, anchorInID, balanceSourceID string, amount decimal.Decimal, note, reason string) (model.TransactionCorrectionResult, error)
	RequestTransactionCorrection(ctx context.Context, branchID, transactionID, requesterID, requestType string, refundAmount *decimal.Decimal, reason string) error
	ListReconciliationOverview(ctx context.Context, asOf time.Time, organizationID string) ([]model.ReconciliationOverviewRow, error)
	ListReconciliationBranch(ctx context.Context, branchID string, asOf time.Time) ([]model.ReconciliationAccountRow, error)
	UpsertReconciliationStated(ctx context.Context, branchID string, asOf time.Time, userID string, entries []model.ReconciliationStatedEntry) error
	ListStockOpnameOverview(ctx context.Context, asOf time.Time, organizationID string) ([]model.StockOpnameOverviewRow, error)
	ListStockOpnameBranch(ctx context.Context, branchID string, asOf time.Time) ([]model.StockOpnameRow, error)
	UpsertStockOpnameStated(ctx context.Context, branchID string, asOf time.Time, userID string, entries []model.StockOpnameStatedEntry) error
	SetTargetStockQty(ctx context.Context, branchID, variantID string, targetQty int, note string) error
	ProfitLossReport(ctx context.Context, branchID string, from, to time.Time) (model.ProfitLossReport, error)
	ProfitLossReportByOrg(ctx context.Context, organizationID string, from, to time.Time) (model.ProfitLossReport, error)
	ListNotifications(ctx context.Context, userID string) (model.NotificationList, error)
	UnreadNotificationCount(ctx context.Context, userID string) (int, error)
	MarkNotificationRead(ctx context.Context, userID, notificationID string) error
	MarkAllNotificationsRead(ctx context.Context, userID string) error
}

func branchFromContext(ctx context.Context) (string, error) {
	u, ok := auth.UserFromContext(ctx)
	if !ok || u.CabangID == "" {
		return "", fmt.Errorf("sesi tidak valid")
	}
	return u.CabangID, nil
}

type Service struct {
	repo Repository
}

func New(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListBalanceSources(ctx context.Context) ([]model.BalanceSource, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListBalanceSources(ctx, bid)
}

func (s *Service) ListTransactions(ctx context.Context, limit int) ([]model.Transaction, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListTransactions(ctx, bid, limit)
}

func (s *Service) ListTransactionsPaginated(ctx context.Context, from, to *time.Time, search string, page, limit int) (model.PaginatedTransactions, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.PaginatedTransactions{}, err
	}
	return s.repo.ListTransactionsPaginated(ctx, bid, from, to, search, page, limit)
}

func (s *Service) BalanceSummaries(ctx context.Context) ([]model.BalanceSummary, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.BalanceSummaries(ctx, bid)
}

func (s *Service) DailyReport(ctx context.Context, calendarDay string) (model.DailyReport, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.DailyReport{}, err
	}
	return s.repo.DailyReport(ctx, bid, calendarDay)
}

func (s *Service) ReportTimezone(ctx context.Context) (string, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return "", err
	}
	return s.repo.GetReportTimezone(ctx, orgID)
}

func (s *Service) ProductTypes() []model.ProductType {
	return model.ProductTypes
}

func (s *Service) CreateTransaction(ctx context.Context, in model.CreateTransactionInput) (model.Transaction, error) {
	if in.Direction != "in" && in.Direction != "out" {
		return model.Transaction{}, fmt.Errorf("arah transaksi harus 'in' atau 'out'")
	}
	if in.ProductType == "" {
		return model.Transaction{}, fmt.Errorf("jenis produk wajib diisi")
	}
	if in.Amount.LessThanOrEqual(decimal.Zero) {
		return model.Transaction{}, fmt.Errorf("nominal harus lebih dari nol")
	}
	if in.Fee.IsNegative() {
		return model.Transaction{}, fmt.Errorf("biaya admin tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	in.BranchID = bid
	if in.SourceMenu == "" {
		in.SourceMenu = model.SourceMenuCatat
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.BalanceSourceID)
	if err != nil {
		return model.Transaction{}, err
	}
	if !ok {
		return model.Transaction{}, fmt.Errorf("sumber saldo tidak ditemukan")
	}

	modal := in.ModalSourceID
	inflow := in.InflowSourceID
	if in.Direction == "in" && modal != "" && inflow != "" && modal != inflow {
		okModal, err := s.repo.BalanceSourceExists(ctx, bid, modal)
		if err != nil {
			return model.Transaction{}, err
		}
		okIn, err := s.repo.BalanceSourceExists(ctx, bid, inflow)
		if err != nil {
			return model.Transaction{}, err
		}
		if !okModal || !okIn {
			return model.Transaction{}, fmt.Errorf("sumber saldo tidak ditemukan")
		}
		buyAmount := in.Amount.Sub(in.Fee)
		if buyAmount.LessThanOrEqual(decimal.Zero) {
			return model.Transaction{}, fmt.Errorf("harga beli harus lebih dari nol")
		}
		if !buyAmount.Add(in.Fee).Equal(in.Amount) {
			return model.Transaction{}, fmt.Errorf("harga jual harus sama dengan beli plus komisi")
		}
		return s.repo.CreateSplitInflowTransaction(ctx, bid, modal, inflow,
			in.ProductType, buyAmount, in.Fee, in.ExternalRef, in.Note)
	}

	return s.repo.CreateTransaction(ctx, in)
}

func (s *Service) ProfitLossReport(ctx context.Context, from, to time.Time) (model.ProfitLossReport, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.ProfitLossReport{}, err
	}
	return s.repo.ProfitLossReport(ctx, bid, from, to)
}

func (s *Service) ProfitLossReportByOrg(ctx context.Context, from, to time.Time) (model.ProfitLossReport, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.ProfitLossReport{}, err
	}
	return s.repo.ProfitLossReportByOrg(ctx, orgID, from, to)
}
