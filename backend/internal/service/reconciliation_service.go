package service

import (
	"context"
	"fmt"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

func parseAsOfDate(s string) (time.Time, error) {
	if s == "" {
		now := time.Now()
		return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location()), nil
	}
	t, err := time.Parse("2006-01-02", s)
	if err != nil {
		return time.Time{}, fmt.Errorf("tanggal tidak valid")
	}
	return t, nil
}

func (s *Service) ReconciliationOverview(ctx context.Context, asOfStr string) ([]model.ReconciliationOverviewRow, error) {
	asOf, err := parseAsOfDate(asOfStr)
	if err != nil {
		return nil, err
	}
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListReconciliationOverview(ctx, asOf, orgID)
}

func (s *Service) ReconciliationBranch(ctx context.Context, branchID, asOfStr string) ([]model.ReconciliationAccountRow, error) {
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
	return s.repo.ListReconciliationBranch(ctx, bid, asOf)
}

func (s *Service) SaveReconciliationStated(ctx context.Context, branchID, asOfStr string, entries []model.ReconciliationStatedEntry) error {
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
		return fmt.Errorf("tidak ada data saldo riil")
	}
	for _, e := range entries {
		if e.StatedBalance.IsNegative() {
			return fmt.Errorf("saldo riil tidak boleh negatif")
		}
	}
	userID := ""
	if u, ok := auth.UserFromContext(ctx); ok {
		userID = u.ID
	}
	err = s.repo.UpsertReconciliationStated(ctx, bid, asOf, userID, entries)
	if err == repository.ErrNotFound {
		return fmt.Errorf("akun tidak ditemukan di cabang ini")
	}
	return err
}