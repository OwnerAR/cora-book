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
	CreateTransaction(ctx context.Context, in model.CreateTransactionInput) (model.Transaction, error)
	BalanceSummaries(ctx context.Context, branchID string) ([]model.BalanceSummary, error)
	DailyReport(ctx context.Context, branchID string, day time.Time) (model.DailyReport, error)
	BalanceSourceExists(ctx context.Context, branchID, id string) (bool, error)
	ListBalanceSourcesAdmin(ctx context.Context, branchID string) ([]model.BalanceSourceAdmin, error)
	SetOpeningBalance(ctx context.Context, branchID, id string, amount decimal.Decimal) error
	CurrentBalance(ctx context.Context, branchID, sourceID string) (decimal.Decimal, error)
	ListTransactionsInRange(ctx context.Context, branchID string, from, to time.Time, limit int) ([]model.Transaction, error)
	ReportSummaryRange(ctx context.Context, branchID string, from, to time.Time) ([]model.ReportSummaryDay, error)
	ListFeeRecommendations(ctx context.Context) ([]model.FeeRecommendation, error)
	GetBalanceSource(ctx context.Context, branchID, id string) (model.BalanceSource, error)
	CreateBalanceSource(ctx context.Context, branchID, name, kind, provider string) (model.BalanceSource, error)
	UpdateBalanceSource(ctx context.Context, branchID, id, name, provider string) (model.BalanceSource, error)
	DeleteBalanceSource(ctx context.Context, branchID, id string) error
	BalanceSourceHasTransactions(ctx context.Context, branchID, id string) (bool, error)
	BalanceSourceReferencedByInventory(ctx context.Context, id string) (bool, error)
	LakupandaiTransfer(ctx context.Context, branchID, bankSourceID, lakupandaiSourceID string, amount, commission decimal.Decimal, externalRef, note string) error
	ConsignmentSale(ctx context.Context, branchID, cashSourceID, supplierName, itemNote string, saleAmount, commission decimal.Decimal) (model.ConsignmentPayable, error)
	ListConsignmentPayables(ctx context.Context, branchID, status string) ([]model.ConsignmentPayable, error)
	ConsignmentSettle(ctx context.Context, branchID, payableID, cashSourceID, note string) (model.ConsignmentPayable, error)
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

func (s *Service) BalanceSummaries(ctx context.Context) ([]model.BalanceSummary, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.BalanceSummaries(ctx, bid)
}

func (s *Service) DailyReport(ctx context.Context, day time.Time) (model.DailyReport, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.DailyReport{}, err
	}
	return s.repo.DailyReport(ctx, bid, day)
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
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.BalanceSourceID)
	if err != nil {
		return model.Transaction{}, err
	}
	if !ok {
		return model.Transaction{}, fmt.Errorf("sumber saldo tidak ditemukan")
	}
	return s.repo.CreateTransaction(ctx, in)
}