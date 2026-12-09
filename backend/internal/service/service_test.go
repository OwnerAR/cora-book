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
func (fakeRepo) CreateTransaction(context.Context, model.CreateTransactionInput) (model.Transaction, error) {
	return model.Transaction{}, nil
}
func (fakeRepo) BalanceSummaries(context.Context, string) ([]model.BalanceSummary, error) {
	return nil, nil
}
func (fakeRepo) DailyReport(context.Context, string, time.Time) (model.DailyReport, error) {
	return model.DailyReport{}, nil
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
func (fakeRepo) ListTransactionsInRange(context.Context, string, time.Time, time.Time, int) ([]model.Transaction, error) {
	return nil, nil
}
func (fakeRepo) ReportSummaryRange(context.Context, string, time.Time, time.Time) ([]model.ReportSummaryDay, error) {
	return nil, nil
}
func (fakeRepo) ListFeeRecommendations(context.Context) ([]model.FeeRecommendation, error) {
	return nil, nil
}

func TestCreateTransactionValidation(t *testing.T) {
	svc := New(fakeRepo{})
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "branch-1"})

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