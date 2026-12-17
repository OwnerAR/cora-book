package service

import (
	"context"
	"fmt"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

func (s *Service) StockOpnameOverview(ctx context.Context, asOfStr string) ([]model.StockOpnameOverviewRow, error) {
	asOf, err := parseAsOfDate(asOfStr)
	if err != nil {
		return nil, err
	}
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListStockOpnameOverview(ctx, asOf, orgID)
}

func (s *Service) StockOpnameBranch(ctx context.Context, branchID, asOfStr string) ([]model.StockOpnameRow, error) {
	asOf, err := parseAsOfDate(asOfStr)
	if err != nil {
		return nil, err
	}
	bid := branchID
	if bid == "" {
		bid, err = branchFromContext(ctx)
		if err != nil {
			return nil, err
		}
	}
	return s.repo.ListStockOpnameBranch(ctx, bid, asOf)
}

func (s *Service) SaveStockOpnameStated(ctx context.Context, branchID, asOfStr string, entries []model.StockOpnameStatedEntry) error {
	asOf, err := parseAsOfDate(asOfStr)
	if err != nil {
		return err
	}
	bid := branchID
	if bid == "" {
		bid, err = branchFromContext(ctx)
		if err != nil {
			return err
		}
	}
	if len(entries) == 0 {
		return fmt.Errorf("tidak ada data stok riil")
	}
	for _, e := range entries {
		if e.StatedQty < 0 {
			return fmt.Errorf("stok riil tidak boleh negatif")
		}
	}
	userID := ""
	if u, ok := auth.UserFromContext(ctx); ok {
		userID = u.ID
	}
	err = s.repo.UpsertStockOpnameStated(ctx, bid, asOf, userID, entries)
	if err == repository.ErrNotFound {
		return fmt.Errorf("varian tidak ditemukan di cabang ini")
	}
	return err
}

func (s *Service) SetTargetStockQty(ctx context.Context, branchID, variantID string, targetQty int, note string) error {
	if targetQty < 0 {
		return fmt.Errorf("stok riil tidak boleh negatif")
	}
	bid := branchID
	if bid == "" {
		var err error
		bid, err = branchFromContext(ctx)
		if err != nil {
			return err
		}
	}
	return s.repo.SetTargetStockQty(ctx, bid, variantID, targetQty, note)
}