package service

import (
	"context"
	"fmt"
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type Repository interface {
	ListBalanceSources(ctx context.Context) ([]model.BalanceSource, error)
	ListTransactions(ctx context.Context, limit int) ([]model.Transaction, error)
	CreateTransaction(ctx context.Context, in model.CreateTransactionInput) (model.Transaction, error)
	BalanceSummaries(ctx context.Context) ([]model.BalanceSummary, error)
	DailyReport(ctx context.Context, day time.Time) (model.DailyReport, error)
	BalanceSourceExists(ctx context.Context, id string) (bool, error)
	ListBalanceSourcesAdmin(ctx context.Context) ([]model.BalanceSourceAdmin, error)
	SetOpeningBalance(ctx context.Context, id string, amount decimal.Decimal) error
	CurrentBalance(ctx context.Context, sourceID string) (decimal.Decimal, error)
	ListTransactionsInRange(ctx context.Context, from, to time.Time, limit int) ([]model.Transaction, error)
	ReportSummaryRange(ctx context.Context, from, to time.Time) ([]model.ReportSummaryDay, error)
}

type Service struct {
	repo Repository
}

func New(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListBalanceSources(ctx context.Context) ([]model.BalanceSource, error) {
	return s.repo.ListBalanceSources(ctx)
}

func (s *Service) ListTransactions(ctx context.Context, limit int) ([]model.Transaction, error) {
	return s.repo.ListTransactions(ctx, limit)
}

func (s *Service) BalanceSummaries(ctx context.Context) ([]model.BalanceSummary, error) {
	return s.repo.BalanceSummaries(ctx)
}

func (s *Service) DailyReport(ctx context.Context, day time.Time) (model.DailyReport, error) {
	return s.repo.DailyReport(ctx, day)
}

func (s *Service) ProductTypes() []struct {
	Value string
	Label string
} {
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
	ok, err := s.repo.BalanceSourceExists(ctx, in.BalanceSourceID)
	if err != nil {
		return model.Transaction{}, err
	}
	if !ok {
		return model.Transaction{}, fmt.Errorf("sumber saldo tidak ditemukan")
	}
	return s.repo.CreateTransaction(ctx, in)
}