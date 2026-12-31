package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type handlerTestRepo struct {
	gotFrom       *time.Time
	gotTo         *time.Time
	gotSearch     string
	gotPage       int
	gotLimit      int
	gotReqType    string
	gotReqReason  string
	gotReqAmount  *decimal.Decimal
}

func (r *handlerTestRepo) ListBalanceSources(context.Context, string) ([]model.BalanceSource, error) {
	return nil, nil
}
func (r *handlerTestRepo) ListTransactions(context.Context, string, int) ([]model.Transaction, error) {
	return nil, nil
}
func (r *handlerTestRepo) ListTransactionsPaginated(_ context.Context, _ string, from, to *time.Time, search string, page, limit int) (model.PaginatedTransactions, error) {
	r.gotFrom = from
	r.gotTo = to
	r.gotSearch = search
	r.gotPage = page
	r.gotLimit = limit
	return model.PaginatedTransactions{
		Transactions: []model.Transaction{},
		Total:        0,
		Page:         page,
		Limit:        limit,
		TotalPages:   1,
	}, nil
}
func (r *handlerTestRepo) SaleContextForTransaction(context.Context, string, string) (*model.TransactionSaleContext, error) {
	return nil, nil
}

func (r *handlerTestRepo) ListTransactionGroup(context.Context, string, string) ([]model.Transaction, error) {
	return []model.Transaction{}, nil
}
func (r *handlerTestRepo) CreateTransaction(context.Context, model.CreateTransactionInput) (model.Transaction, error) {
	return model.Transaction{}, nil
}
func (r *handlerTestRepo) CreateSplitInflowTransaction(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, string, string) (model.Transaction, error) {
	return model.Transaction{}, nil
}
func (r *handlerTestRepo) BalanceSummaries(context.Context, string) ([]model.BalanceSummary, error) {
	return nil, nil
}
func (r *handlerTestRepo) DailyReport(context.Context, string, string) (model.DailyReport, error) {
	return model.DailyReport{}, nil
}
func (r *handlerTestRepo) GetReportTimezone(context.Context, string) (string, error) {
	return "Asia/Jakarta", nil
}
func (r *handlerTestRepo) BalanceSourceExists(context.Context, string, string) (bool, error) {
	return true, nil
}
func (r *handlerTestRepo) ListBalanceSourcesAdmin(context.Context, string) ([]model.BalanceSourceAdmin, error) {
	return nil, nil
}
func (r *handlerTestRepo) SetOpeningBalance(context.Context, string, string, decimal.Decimal) error {
	return nil
}
func (r *handlerTestRepo) CurrentBalance(context.Context, string, string) (decimal.Decimal, error) {
	return decimal.Zero, nil
}
func (r *handlerTestRepo) ListTransactionsInRange(context.Context, string, time.Time, time.Time, int, bool) ([]model.Transaction, error) {
	return nil, nil
}
func (r *handlerTestRepo) ReportSummaryByBranchRange(context.Context, string, time.Time, time.Time) ([]model.ReportSummaryBranch, error) {
	return nil, nil
}

func (r *handlerTestRepo) ReportSummaryRange(context.Context, string, time.Time, time.Time) ([]model.ReportSummaryDay, error) {
	return nil, nil
}
func (r *handlerTestRepo) ListFeeRecommendations(context.Context, string) ([]model.FeeRecommendation, error) {
	return nil, nil
}
func (r *handlerTestRepo) GetBalanceSource(context.Context, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{}, nil
}
func (r *handlerTestRepo) CreateBalanceSource(context.Context, string, string, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{}, nil
}
func (r *handlerTestRepo) UpdateBalanceSource(context.Context, string, string, string, string) (model.BalanceSource, error) {
	return model.BalanceSource{}, nil
}
func (r *handlerTestRepo) DeleteBalanceSource(context.Context, string, string) error { return nil }
func (r *handlerTestRepo) BalanceSourceHasTransactions(context.Context, string, string) (bool, error) {
	return false, nil
}
func (r *handlerTestRepo) BalanceSourceReferencedByInventory(context.Context, string) (bool, error) {
	return false, nil
}
func (r *handlerTestRepo) LakupandaiTarikTunai(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) (model.Transaction, error) {
	return model.Transaction{}, nil
}

func (r *handlerTestRepo) ProfitLossReport(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func (r *handlerTestRepo) ProfitLossReportByOrg(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}
func (r *handlerTestRepo) LakupandaiTransfer(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) error {
	return nil
}
func (r *handlerTestRepo) ConsignmentSale(context.Context, string, string, string, decimal.Decimal, decimal.Decimal) (model.ConsignmentPayable, error) {
	return model.ConsignmentPayable{}, nil
}
func (r *handlerTestRepo) ListConsignmentPayables(context.Context, string, string) ([]model.ConsignmentPayable, error) {
	return nil, nil
}
func (r *handlerTestRepo) ConsignmentSettle(context.Context, string, string, string, string) (model.ConsignmentPayable, error) {
	return model.ConsignmentPayable{}, nil
}
func (r *handlerTestRepo) ListConsignmentStock(context.Context, string, bool) ([]model.ConsignmentStock, error) {
	return nil, nil
}
func (r *handlerTestRepo) ReceiveConsignmentStock(context.Context, string, string, string, string, int) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (r *handlerTestRepo) PatchConsignmentStock(context.Context, string, string, int, string) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (r *handlerTestRepo) GetConsignmentStock(context.Context, string, string) (model.ConsignmentStock, error) {
	return model.ConsignmentStock{}, nil
}
func (r *handlerTestRepo) HasOpenConsignmentPayableForStock(context.Context, string, string) (bool, error) {
	return false, nil
}
func (r *handlerTestRepo) DeleteConsignmentStock(context.Context, string, string) error { return nil }
func (r *handlerTestRepo) ListBranchLoans(context.Context, string, string) ([]model.BranchLoan, error) {
	return nil, nil
}
func (r *handlerTestRepo) DisburseBranchLoan(context.Context, model.BranchLoanDisburseInput) (model.BranchLoan, error) {
	return model.BranchLoan{}, nil
}
func (r *handlerTestRepo) SettleBranchLoan(context.Context, string, string, string, string) (model.BranchLoan, error) {
	return model.BranchLoan{}, nil
}
func (r *handlerTestRepo) VoidTransactionGroup(context.Context, string, string, string, string) (model.TransactionCorrectionResult, error) {
	return model.TransactionCorrectionResult{}, nil
}
func (r *handlerTestRepo) RefundTransaction(context.Context, string, string, string, decimal.Decimal, string, string) (model.TransactionCorrectionResult, error) {
	return model.TransactionCorrectionResult{}, nil
}
func (r *handlerTestRepo) RequestTransactionCorrection(_ context.Context, _, _, _, requestType string, refundAmount *decimal.Decimal, reason string) error {
	r.gotReqType = requestType
	r.gotReqAmount = refundAmount
	r.gotReqReason = reason
	return nil
}
func (r *handlerTestRepo) ListReconciliationOverview(context.Context, time.Time, string) ([]model.ReconciliationOverviewRow, error) {
	return nil, nil
}
func (r *handlerTestRepo) ListReconciliationBranch(context.Context, string, time.Time) ([]model.ReconciliationAccountRow, error) {
	return nil, nil
}
func (r *handlerTestRepo) UpsertReconciliationStated(context.Context, string, time.Time, string, []model.ReconciliationStatedEntry) error {
	return nil
}
func (r *handlerTestRepo) ListStockOpnameOverview(context.Context, time.Time, string) ([]model.StockOpnameOverviewRow, error) {
	return nil, nil
}
func (r *handlerTestRepo) ListStockOpnameBranch(context.Context, string, time.Time) ([]model.StockOpnameRow, error) {
	return nil, nil
}
func (r *handlerTestRepo) UpsertStockOpnameStated(context.Context, string, time.Time, string, []model.StockOpnameStatedEntry) error {
	return nil
}
func (r *handlerTestRepo) SetTargetStockQty(context.Context, string, string, int, string) error {
	return nil
}
func (r *handlerTestRepo) ListNotifications(context.Context, string) (model.NotificationList, error) {
	return model.NotificationList{}, nil
}
func (r *handlerTestRepo) UnreadNotificationCount(context.Context, string) (int, error) {
	return 0, nil
}
func (r *handlerTestRepo) MarkNotificationRead(context.Context, string, string) error { return nil }
func (r *handlerTestRepo) MarkAllNotificationsRead(context.Context, string) error     { return nil }

func authedReq(method, target, body string) *http.Request {
	req := httptest.NewRequest(method, target, strings.NewReader(body))
	ctx := auth.WithUser(req.Context(), model.User{
		ID:       "user-1",
		CabangID:       "branch-1",
		OrganizationID: "org-1",
		Role:           "operator",
	})
	return req.WithContext(ctx)
}

func TestListTransactionsPagedHandler(t *testing.T) {
	repo := &handlerTestRepo{}
	h := &Handler{svc: service.New(repo)}

	// Valid request with filters, search query & custom limit
	rec := httptest.NewRecorder()
	h.listTransactionsPaged(rec, authedReq(http.MethodGet, "/api/transactions/paged?from=2026-12-01&to=2026-12-10&q=Payzone&page=3&limit=35", ""))
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if repo.gotPage != 3 || repo.gotLimit != 35 || repo.gotSearch != "Payzone" || repo.gotFrom == nil || repo.gotTo == nil {
		t.Fatalf("unexpected params forwarded: %+v", repo)
	}
	var out model.PaginatedTransactions
	if err := json.NewDecoder(rec.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	if out.Transactions == nil {
		t.Fatal("expected non-nil transactions slice")
	}

	// Out-of-range limit
	recBadLimit := httptest.NewRecorder()
	h.listTransactionsPaged(recBadLimit, authedReq(http.MethodGet, "/api/transactions/paged?limit=201", ""))
	if recBadLimit.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for limit=201, got %d", recBadLimit.Code)
	}

	// Inverted date range
	recBadDates := httptest.NewRecorder()
	h.listTransactionsPaged(recBadDates, authedReq(http.MethodGet, "/api/transactions/paged?from=2026-12-10&to=2026-12-05", ""))
	if recBadDates.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for inverted dates, got %d", recBadDates.Code)
	}
}

func TestRequestTransactionCorrectionHandler(t *testing.T) {
	repo := &handlerTestRepo{}
	h := &Handler{svc: service.New(repo)}

	r := chi.NewRouter()
	r.Post("/api/transactions/{id}/correction-request", h.requestTransactionCorrection)

	// Missing reason
	recMissingReason := httptest.NewRecorder()
	r.ServeHTTP(recMissingReason, authedReq(http.MethodPost, "/api/transactions/tx-1/correction-request", `{"type":"void","reason":"   "}`))
	if recMissingReason.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for blank reason, got %d", recMissingReason.Code)
	}

	// Valid refund request with amount
	recOK := httptest.NewRecorder()
	r.ServeHTTP(recOK, authedReq(http.MethodPost, "/api/transactions/tx-1/correction-request", `{"type":"refund","amount":"12000","reason":"Salah input nominal"}`))
	if recOK.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", recOK.Code, recOK.Body.String())
	}
	if repo.gotReqType != "refund" || repo.gotReqReason != "Salah input nominal" || repo.gotReqAmount == nil || !repo.gotReqAmount.Equal(decimal.NewFromInt(12000)) {
		t.Fatalf("unexpected repo args: %+v", repo)
	}
}
