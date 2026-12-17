package service

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

func (s *Service) ListBalanceSourcesAdmin(ctx context.Context, branchID string) ([]model.BalanceSourceAdmin, error) {
	bid := strings.TrimSpace(branchID)
	if bid == "" {
		var err error
		bid, err = branchFromContext(ctx)
		if err != nil {
			return nil, err
		}
	}
	return s.repo.ListBalanceSourcesAdmin(ctx, bid)
}

func (s *Service) SetOpeningBalance(ctx context.Context, sourceID string, amount decimal.Decimal) error {
	if amount.IsNegative() {
		return fmt.Errorf("saldo awal tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return err
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, sourceID)
	if err != nil {
		return err
	}
	if !ok {
		return fmt.Errorf("sumber saldo tidak ditemukan")
	}
	err = s.repo.SetOpeningBalance(ctx, bid, sourceID, amount)
	if err == repository.ErrNotFound {
		return fmt.Errorf("sumber saldo tidak ditemukan")
	}
	return err
}

func (s *Service) SetTargetBalance(ctx context.Context, sourceID string, target decimal.Decimal, note string) (model.Transaction, error) {
	if target.IsNegative() {
		return model.Transaction{}, fmt.Errorf("saldo target tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	current, err := s.repo.CurrentBalance(ctx, bid, sourceID)
	if err == repository.ErrNotFound {
		return model.Transaction{}, fmt.Errorf("sumber saldo tidak ditemukan")
	}
	if err != nil {
		return model.Transaction{}, err
	}
	delta := target.Sub(current)
	if delta.IsZero() {
		return model.Transaction{}, fmt.Errorf("saldo sudah sesuai target")
	}
	direction := "in"
	amount := delta
	if delta.IsNegative() {
		direction = "out"
		amount = delta.Abs()
	}
	noteText := fmt.Sprintf("Penyesuaian ke %s", target.String())
	if note != "" {
		noteText = note
	}
	return s.repo.CreateTransaction(ctx, model.CreateTransactionInput{
		BranchID:        bid,
		BalanceSourceID: sourceID,
		Direction:       direction,
		ProductType:     model.ProductTypePenyesuaian,
		Amount:          amount,
		Fee:             decimal.Zero,
		Note:            noteText,
		SourceMenu:      model.SourceMenuSaldo,
	})
}

func (s *Service) ReportTransactions(ctx context.Context, from, to time.Time, limit int, includeVoided bool) ([]model.Transaction, error) {
	if !to.After(from) {
		return nil, fmt.Errorf("rentang tanggal tidak valid")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListTransactionsInRange(ctx, bid, from, to, limit, includeVoided)
}

func (s *Service) ReportSummary(ctx context.Context, from, to time.Time) ([]model.ReportSummaryDay, error) {
	if !to.After(from) {
		return nil, fmt.Errorf("rentang tanggal tidak valid")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ReportSummaryRange(ctx, bid, from, to)
}

func (s *Service) ReportSummaryByBranch(ctx context.Context, from, to time.Time) ([]model.ReportSummaryBranch, error) {
	if !to.After(from) {
		return nil, fmt.Errorf("rentang tanggal tidak valid")
	}
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ReportSummaryByBranchRange(ctx, orgID, from, to)
}