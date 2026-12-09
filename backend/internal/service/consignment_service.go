package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

type ConsignmentSaleInput struct {
	SupplierName   string
	ItemNote       string
	SaleAmount     decimal.Decimal
	Commission     decimal.Decimal
	CashSourceID   string
}

func (s *Service) RecordConsignmentSale(ctx context.Context, in ConsignmentSaleInput) (model.ConsignmentPayable, error) {
	if strings.TrimSpace(in.SupplierName) == "" {
		return model.ConsignmentPayable{}, fmt.Errorf("nama penitip wajib diisi")
	}
	if in.SaleAmount.LessThanOrEqual(decimal.Zero) {
		return model.ConsignmentPayable{}, fmt.Errorf("harga laku harus lebih dari nol")
	}
	if in.Commission.IsNegative() {
		return model.ConsignmentPayable{}, fmt.Errorf("komisi tidak boleh negatif")
	}
	modal := in.SaleAmount.Sub(in.Commission)
	if modal.IsNegative() {
		return model.ConsignmentPayable{}, fmt.Errorf("komisi tidak boleh lebih besar dari harga laku")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.CashSourceID)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	if !ok {
		return model.ConsignmentPayable{}, fmt.Errorf("sumber kas tidak ditemukan")
	}
	return s.repo.ConsignmentSale(ctx, bid, in.CashSourceID,
		strings.TrimSpace(in.SupplierName), strings.TrimSpace(in.ItemNote), in.SaleAmount, in.Commission)
}

func (s *Service) ListConsignmentPayables(ctx context.Context, status string) ([]model.ConsignmentPayable, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListConsignmentPayables(ctx, bid, status)
}

func (s *Service) SettleConsignmentPayable(ctx context.Context, id, cashSourceID, note string) (model.ConsignmentPayable, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, cashSourceID)
	if err != nil {
		return model.ConsignmentPayable{}, err
	}
	if !ok {
		return model.ConsignmentPayable{}, fmt.Errorf("sumber kas tidak ditemukan")
	}
	p, err := s.repo.ConsignmentSettle(ctx, bid, id, cashSourceID, strings.TrimSpace(note))
	if err == repository.ErrNotFound {
		return model.ConsignmentPayable{}, fmt.Errorf("hutang titip tidak ditemukan atau sudah lunas")
	}
	return p, err
}