package service

import (
	"context"
	"fmt"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

type InventoryRepository interface {
	ListVariants(ctx context.Context, organizationID string, activeOnly bool) ([]model.ProductVariant, error)
	CreateVariant(ctx context.Context, organizationID string, v model.ProductVariant) (model.ProductVariant, error)
	GetVariant(ctx context.Context, id string) (model.ProductVariant, error)
	ListStockByBranch(ctx context.Context, branchID string) ([]model.StockLevel, error)
	ListAllStock(ctx context.Context) ([]model.StockLevel, error)
	ReceiveStock(ctx context.Context, variantID, branchID string, qty int, unitCost decimal.Decimal, note string) error
	ReceiveFuelStock(ctx context.Context, variantID, branchID, cashSourceID string, qty int, totalPaid decimal.Decimal, note string) error
	ListStockBatches(ctx context.Context) ([]model.StockBatch, error)
	ListActivationProfiles(ctx context.Context, organizationID string, activeOnly bool) ([]model.ActivationProfile, error)
	CreateActivationProfile(ctx context.Context, organizationID string, p model.ActivationProfile) (model.ActivationProfile, error)
	SellActVoucherFisik(ctx context.Context, branchID, blankVariantID, ppobSourceID, cashSourceID string,
		ppobAmount, sellAmount decimal.Decimal, qty int, profileID *string, externalRef, note string) (model.VoucherSale, error)
	SellVoucherReady(ctx context.Context, branchID, readyVariantID, cashSourceID string,
		sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error)
	SellAccessory(ctx context.Context, branchID, variantID, cashSourceID string,
		sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error)
	SellFuelRetail(ctx context.Context, branchID, variantID, cashSourceID string,
		sellAmount decimal.Decimal, qty int, note string) (model.VoucherSale, error)
	ListVoucherSales(ctx context.Context, branchID string, limit int) ([]model.VoucherSale, error)
	BalanceSourceExists(ctx context.Context, branchID, id string) (bool, error)
}

type InventoryService struct {
	repo InventoryRepository
}

func NewInventory(repo InventoryRepository) *InventoryService {
	return &InventoryService{repo: repo}
}

func (s *InventoryService) branchID(ctx context.Context) (string, error) {
	u, ok := auth.UserFromContext(ctx)
	if !ok {
		return "", fmt.Errorf("sesi tidak valid")
	}
	return u.CabangID, nil
}

func (s *InventoryService) ListVariants(ctx context.Context) ([]model.ProductVariant, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListVariants(ctx, orgID, true)
}

func (s *InventoryService) ListVariantsAdmin(ctx context.Context) ([]model.ProductVariant, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListVariants(ctx, orgID, false)
}

func (s *InventoryService) CreateVariant(ctx context.Context, v model.ProductVariant) (model.ProductVariant, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.ProductVariant{}, err
	}
	if v.Name == "" || v.VariantType == "" {
		return model.ProductVariant{}, fmt.Errorf("nama dan jenis varian wajib")
	}
	if v.CostPrice.IsNegative() {
		return model.ProductVariant{}, fmt.Errorf("HPP tidak boleh negatif")
	}
	return s.repo.CreateVariant(ctx, orgID, v)
}

func (s *InventoryService) StockForBranch(ctx context.Context) ([]model.StockLevel, error) {
	bid, err := s.branchID(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListStockByBranch(ctx, bid)
}

func (s *InventoryService) AllStock(ctx context.Context) ([]model.StockLevel, error) {
	return s.repo.ListAllStock(ctx)
}

func (s *InventoryService) ReceiveStock(ctx context.Context, variantID, branchID string, qty int, unitCost decimal.Decimal, note string) error {
	if qty <= 0 {
		return fmt.Errorf("jumlah terima stok harus lebih dari nol")
	}
	v, err := s.repo.GetVariant(ctx, variantID)
	if err == repository.ErrNotFound {
		return fmt.Errorf("varian tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if v.VariantType == model.VariantTypeFuelRetail {
		return fmt.Errorf("gunakan total bayar dan kas laci untuk terima stok bensin")
	}
	fifo := model.VariantUsesFIFO(v.VariantType)
	if fifo {
		if unitCost.LessThanOrEqual(decimal.Zero) {
			return fmt.Errorf("HPP per lembar wajib untuk voucher jadi dan aksesoris")
		}
	} else {
		unitCost = v.CostPrice
	}
	return s.repo.ReceiveStock(ctx, variantID, branchID, qty, unitCost, note)
}

func (s *InventoryService) ReceiveFuelStock(ctx context.Context, variantID, branchID, cashSourceID string, qty int, totalPaid decimal.Decimal, note string) error {
	if qty <= 0 {
		return fmt.Errorf("jumlah terima stok harus lebih dari nol")
	}
	if totalPaid.LessThanOrEqual(decimal.Zero) {
		return fmt.Errorf("total bayar harus lebih dari nol")
	}
	if cashSourceID == "" {
		return fmt.Errorf("sumber kas wajib untuk beli stok bensin")
	}
	v, err := s.repo.GetVariant(ctx, variantID)
	if err == repository.ErrNotFound {
		return fmt.Errorf("varian tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if v.VariantType != model.VariantTypeFuelRetail {
		return fmt.Errorf("varian bukan bensin eceran")
	}
	ok, err := s.repo.BalanceSourceExists(ctx, branchID, cashSourceID)
	if err != nil || !ok {
		return fmt.Errorf("sumber kas tidak valid untuk cabang ini")
	}
	return s.repo.ReceiveFuelStock(ctx, variantID, branchID, cashSourceID, qty, totalPaid, note)
}

func (s *InventoryService) ListStockBatches(ctx context.Context) ([]model.StockBatch, error) {
	return s.repo.ListStockBatches(ctx)
}

func (s *InventoryService) ListProfiles(ctx context.Context) ([]model.ActivationProfile, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListActivationProfiles(ctx, orgID, true)
}

func (s *InventoryService) ListProfilesAdmin(ctx context.Context) ([]model.ActivationProfile, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListActivationProfiles(ctx, orgID, false)
}

func (s *InventoryService) CreateProfile(ctx context.Context, p model.ActivationProfile) (model.ActivationProfile, error) {
	if p.Name == "" || p.BlankVariantID == "" {
		return model.ActivationProfile{}, fmt.Errorf("nama dan voucher kosong wajib")
	}
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.ActivationProfile{}, err
	}
	return s.repo.CreateActivationProfile(ctx, orgID, p)
}

type SellActInput struct {
	BlankVariantID string
	PpobSourceID   string
	CashSourceID   string
	PpobAmount     decimal.Decimal
	SellAmount     decimal.Decimal
	Qty            int
	ProfileID      string
	ExternalRef    string
	Note           string
}

func (s *InventoryService) SellAct(ctx context.Context, in SellActInput) (model.VoucherSale, error) {
	bid, err := s.branchID(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if in.Qty <= 0 {
		in.Qty = 1
	}
	if in.PpobAmount.LessThanOrEqual(decimal.Zero) || in.SellAmount.LessThanOrEqual(decimal.Zero) {
		return model.VoucherSale{}, fmt.Errorf("nominal PPOB dan jual harus lebih dari nol")
	}
	for _, id := range []string{in.PpobSourceID, in.CashSourceID} {
		ok, err := s.repo.BalanceSourceExists(ctx, bid, id)
		if err != nil || !ok {
			return model.VoucherSale{}, fmt.Errorf("sumber saldo tidak valid")
		}
	}
	var pid *string
	if in.ProfileID != "" {
		pid = &in.ProfileID
	}
	return s.repo.SellActVoucherFisik(ctx, bid, in.BlankVariantID, in.PpobSourceID, in.CashSourceID,
		in.PpobAmount, in.SellAmount, in.Qty, pid, in.ExternalRef, in.Note)
}

type SellReadyInput struct {
	ReadyVariantID string
	CashSourceID   string
	SellAmount     decimal.Decimal
	Qty            int
	Note           string
}

func (s *InventoryService) SellReady(ctx context.Context, in SellReadyInput) (model.VoucherSale, error) {
	bid, err := s.branchID(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if in.Qty <= 0 {
		in.Qty = 1
	}
	if in.SellAmount.LessThanOrEqual(decimal.Zero) {
		return model.VoucherSale{}, fmt.Errorf("harga jual harus lebih dari nol")
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.CashSourceID)
	if err != nil || !ok {
		return model.VoucherSale{}, fmt.Errorf("sumber kas tidak valid")
	}
	return s.repo.SellVoucherReady(ctx, bid, in.ReadyVariantID, in.CashSourceID, in.SellAmount, in.Qty, in.Note)
}

type SellAccessoryInput struct {
	VariantID    string
	CashSourceID string
	SellAmount   decimal.Decimal
	Qty          int
	Note         string
}

func (s *InventoryService) SellAccessory(ctx context.Context, in SellAccessoryInput) (model.VoucherSale, error) {
	bid, err := s.branchID(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if in.Qty <= 0 {
		in.Qty = 1
	}
	if in.SellAmount.LessThanOrEqual(decimal.Zero) {
		return model.VoucherSale{}, fmt.Errorf("harga jual harus lebih dari nol")
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.CashSourceID)
	if err != nil || !ok {
		return model.VoucherSale{}, fmt.Errorf("sumber kas tidak valid")
	}
	return s.repo.SellAccessory(ctx, bid, in.VariantID, in.CashSourceID, in.SellAmount, in.Qty, in.Note)
}

type SellFuelInput struct {
	VariantID    string
	CashSourceID string
	SellAmount   decimal.Decimal
	Qty          int
	Note         string
}

func (s *InventoryService) SellFuelRetail(ctx context.Context, in SellFuelInput) (model.VoucherSale, error) {
	bid, err := s.branchID(ctx)
	if err != nil {
		return model.VoucherSale{}, err
	}
	if in.Qty <= 0 {
		in.Qty = 1
	}
	if in.SellAmount.LessThanOrEqual(decimal.Zero) {
		return model.VoucherSale{}, fmt.Errorf("harga jual harus lebih dari nol")
	}
	ok, err := s.repo.BalanceSourceExists(ctx, bid, in.CashSourceID)
	if err != nil || !ok {
		return model.VoucherSale{}, fmt.Errorf("sumber kas tidak valid")
	}
	return s.repo.SellFuelRetail(ctx, bid, in.VariantID, in.CashSourceID, in.SellAmount, in.Qty, in.Note)
}

func (s *InventoryService) ListSales(ctx context.Context, adminAllBranches bool) ([]model.VoucherSale, error) {
	bid := ""
	if !adminAllBranches {
		var err error
		bid, err = s.branchID(ctx)
		if err != nil {
			return nil, err
		}
	}
	return s.repo.ListVoucherSales(ctx, bid, 200)
}