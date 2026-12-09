package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

func (s *Service) LakupandaiTarikTunai(ctx context.Context, lakupandaiSourceID string, amount, fee decimal.Decimal, externalRef, note string) (model.Transaction, error) {
	if amount.LessThanOrEqual(decimal.Zero) {
		return model.Transaction{}, fmt.Errorf("nominal harus lebih dari nol")
	}
	if fee.IsNegative() {
		return model.Transaction{}, fmt.Errorf("komisi tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	if err := s.assertAgentSource(ctx, bid, lakupandaiSourceID); err != nil {
		return model.Transaction{}, err
	}
	return s.repo.CreateTransaction(ctx, model.CreateTransactionInput{
		BranchID:        bid,
		BalanceSourceID: lakupandaiSourceID,
		Direction:       "in",
		ProductType:     "cash_withdrawal",
		Amount:          amount,
		Fee:             fee,
		ExternalRef:     strings.TrimSpace(externalRef),
		Note:            strings.TrimSpace(note),
	})
}

type LakupandaiTransferInput struct {
	BankSourceID       string
	LakupandaiSourceID string
	Amount             decimal.Decimal
	Commission         decimal.Decimal
	ExternalRef        string
	Note               string
}

func (s *Service) LakupandaiTransfer(ctx context.Context, in LakupandaiTransferInput) error {
	if in.Amount.LessThanOrEqual(decimal.Zero) {
		return fmt.Errorf("nominal transfer harus lebih dari nol")
	}
	if in.Commission.IsNegative() {
		return fmt.Errorf("komisi tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return err
	}
	dest, err := s.repo.GetBalanceSource(ctx, bid, in.BankSourceID)
	if err == repository.ErrNotFound {
		return fmt.Errorf("akun penerima tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if dest.Kind != "bank" && dest.Kind != "ppob" {
		return fmt.Errorf("akun penerima harus rekening atau saldo PPOB")
	}
	if err := s.assertAgentSource(ctx, bid, in.LakupandaiSourceID); err != nil {
		return err
	}
	return s.repo.LakupandaiTransfer(ctx, bid, in.BankSourceID, in.LakupandaiSourceID,
		in.Amount, in.Commission, strings.TrimSpace(in.ExternalRef), strings.TrimSpace(in.Note))
}

func (s *Service) assertAgentSource(ctx context.Context, branchID, sourceID string) error {
	src, err := s.repo.GetBalanceSource(ctx, branchID, sourceID)
	if err == repository.ErrNotFound {
		return fmt.Errorf("akun Lakupandai tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if src.Kind != "agent" {
		return fmt.Errorf("pilih sumber saldo jenis agen (Lakupandai)")
	}
	return nil
}