package service

import (
	"context"
	"fmt"
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

func (s *Service) ListBalanceSourcesAdmin(ctx context.Context) ([]model.BalanceSourceAdmin, error) {
	return s.repo.ListBalanceSourcesAdmin(ctx)
}

func (s *Service) SetOpeningBalance(ctx context.Context, sourceID string, amount decimal.Decimal) error {
	if amount.IsNegative() {
		return fmt.Errorf("saldo awal tidak boleh negatif")
	}
	ok, err := s.repo.BalanceSourceExists(ctx, sourceID)
	if err != nil {
		return err
	}
	if !ok {
		return fmt.Errorf("sumber saldo tidak ditemukan")
	}
	err = s.repo.SetOpeningBalance(ctx, sourceID, amount)
	if err == repository.ErrNotFound {
		return fmt.Errorf("sumber saldo tidak ditemukan")
	}
	return err
}

func (s *Service) SetTargetBalance(ctx context.Context, sourceID string, target decimal.Decimal, note string) (model.Transaction, error) {
	if target.IsNegative() {
		return model.Transaction{}, fmt.Errorf("saldo target tidak boleh negatif")
	}
	current, err := s.repo.CurrentBalance(ctx, sourceID)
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
		BalanceSourceID: sourceID,
		Direction:       direction,
		ProductType:     model.ProductTypePenyesuaian,
		Amount:          amount,
		Fee:             decimal.Zero,
		Note:            noteText,
	})
}

func (s *Service) ReportTransactions(ctx context.Context, from, to time.Time, limit int) ([]model.Transaction, error) {
	if !to.After(from) {
		return nil, fmt.Errorf("rentang tanggal tidak valid")
	}
	return s.repo.ListTransactionsInRange(ctx, from, to, limit)
}

func (s *Service) ReportSummary(ctx context.Context, from, to time.Time) ([]model.ReportSummaryDay, error) {
	if !to.After(from) {
		return nil, fmt.Errorf("rentang tanggal tidak valid")
	}
	return s.repo.ReportSummaryRange(ctx, from, to)
}