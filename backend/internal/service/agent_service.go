package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

type LakupandaiTarikInput struct {
	LakupandaiSourceID string
	CommissionSourceID string
	Amount             decimal.Decimal
	Fee                decimal.Decimal
	AdminFee           decimal.Decimal
	AdminCashSourceID  string
	ExternalRef        string
	Note               string
}

func (s *Service) LakupandaiTarikTunai(ctx context.Context, in LakupandaiTarikInput) (model.Transaction, error) {
	if in.Amount.LessThanOrEqual(decimal.Zero) {
		return model.Transaction{}, fmt.Errorf("nominal harus lebih dari nol")
	}
	if in.Fee.IsNegative() {
		return model.Transaction{}, fmt.Errorf("komisi tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	if err := s.assertAgentSource(ctx, bid, in.LakupandaiSourceID); err != nil {
		return model.Transaction{}, err
	}
	// Validate commission source
	if in.Fee.IsPositive() && in.CommissionSourceID == "" {
		return model.Transaction{}, fmt.Errorf("akun komisi wajib dipilih jika ada komisi")
	}

	adminCashID, err := s.resolveAdminCashSource(ctx, bid, in.AdminCashSourceID, in.AdminFee)
	if err != nil {
		return model.Transaction{}, err
	}
	return s.repo.LakupandaiTarikTunai(ctx, bid, in.LakupandaiSourceID, adminCashID, in.CommissionSourceID,
		in.Amount, in.Fee, in.AdminFee, strings.TrimSpace(in.ExternalRef), strings.TrimSpace(in.Note))
}

type LakupandaiTransferInput struct {
	BankSourceID       string
	LakupandaiSourceID string
	Amount             decimal.Decimal
	Commission         decimal.Decimal
	AdminFee           decimal.Decimal
	AdminCashSourceID  string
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
	adminCashID, err := s.resolveAdminCashSource(ctx, bid, in.AdminCashSourceID, in.AdminFee)
	if err != nil {
		return err
	}
	return s.repo.LakupandaiTransfer(ctx, bid, in.BankSourceID, in.LakupandaiSourceID, adminCashID,
		in.Amount, in.Commission, in.AdminFee, strings.TrimSpace(in.ExternalRef), strings.TrimSpace(in.Note))
}

func (s *Service) resolveAdminCashSource(ctx context.Context, branchID, cashSourceID string, adminFee decimal.Decimal) (string, error) {
	if adminFee.IsNegative() {
		return "", fmt.Errorf("biaya admin tidak boleh negatif")
	}
	if !adminFee.IsPositive() {
		return "", nil
	}
	if cashSourceID == "" {
		return "", fmt.Errorf("pilih kas untuk biaya admin pelanggan")
	}
	src, err := s.repo.GetBalanceSource(ctx, branchID, cashSourceID)
	if err == repository.ErrNotFound {
		return "", fmt.Errorf("kas untuk biaya admin tidak ditemukan")
	}
	if err != nil {
		return "", err
	}
	if src.Kind != "cash" {
		return "", fmt.Errorf("biaya admin harus masuk ke kas laci")
	}
	return cashSourceID, nil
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