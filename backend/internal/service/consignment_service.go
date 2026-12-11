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
	StockID      string
	SaleAmount   decimal.Decimal
	Commission   decimal.Decimal
	CashSourceID string
}

func (s *Service) RecordConsignmentSale(ctx context.Context, in ConsignmentSaleInput) (model.ConsignmentPayable, error) {
	if strings.TrimSpace(in.StockID) == "" {
		return model.ConsignmentPayable{}, fmt.Errorf("pilih barang titip dari stok")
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
	return s.repo.ConsignmentSale(ctx, bid, in.StockID, in.CashSourceID, in.SaleAmount, in.Commission)
}

func (s *Service) ListConsignmentStock(ctx context.Context, includeZero bool) ([]model.ConsignmentStock, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListConsignmentStock(ctx, bid, includeZero)
}

func (s *Service) ReceiveConsignmentStock(ctx context.Context, supplierName, productName, note string, qty int) (model.ConsignmentStock, error) {
	if strings.TrimSpace(supplierName) == "" || strings.TrimSpace(productName) == "" {
		return model.ConsignmentStock{}, fmt.Errorf("nama penitip dan produk wajib diisi")
	}
	if qty < 1 {
		return model.ConsignmentStock{}, fmt.Errorf("jumlah minimal 1")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.ConsignmentStock{}, err
	}
	return s.repo.ReceiveConsignmentStock(ctx, bid,
		strings.TrimSpace(supplierName), strings.TrimSpace(productName), strings.TrimSpace(note), qty)
}

func (s *Service) DeleteConsignmentStock(ctx context.Context, id string) error {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return err
	}
	row, err := s.repo.GetConsignmentStock(ctx, bid, id)
	if err == repository.ErrNotFound {
		return fmt.Errorf("stok tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if row.Qty > 0 {
		return fmt.Errorf("hanya baris stok habis yang bisa dihapus")
	}
	open, err := s.repo.HasOpenConsignmentPayableForStock(ctx, bid, id)
	if err != nil {
		return err
	}
	if open {
		return fmt.Errorf("masih ada hutang modal — setor atau selesaikan dulu")
	}
	if err := s.repo.DeleteConsignmentStock(ctx, bid, id); err == repository.ErrNotFound {
		return fmt.Errorf("stok tidak ditemukan atau belum habis")
	} else if err != nil {
		return err
	}
	return nil
}

func (s *Service) PatchConsignmentStock(ctx context.Context, id string, qty int, note string) (model.ConsignmentStock, error) {
	if qty < 0 {
		return model.ConsignmentStock{}, fmt.Errorf("stok tidak boleh negatif")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.ConsignmentStock{}, err
	}
	sRow, err := s.repo.PatchConsignmentStock(ctx, bid, id, qty, note)
	if err == repository.ErrNotFound {
		return model.ConsignmentStock{}, fmt.Errorf("stok tidak ditemukan")
	}
	return sRow, err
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