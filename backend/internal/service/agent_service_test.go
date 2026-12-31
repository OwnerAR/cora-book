package service

import (
	"context"
	"testing"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

type lakupandaiTransferFake struct {
	fakeRepo
	destKind      string
	transferCalls int
}

func (f *lakupandaiTransferFake) GetBalanceSource(_ context.Context, _, id string) (model.BalanceSource, error) {
	if id == "dest" {
		return model.BalanceSource{ID: id, Kind: f.destKind}, nil
	}
	if id == "agent" {
		return model.BalanceSource{ID: id, Kind: "agent"}, nil
	}
	if id == "kas" {
		return model.BalanceSource{ID: id, Kind: "cash"}, nil
	}
	return model.BalanceSource{}, repository.ErrNotFound
}

func (f *lakupandaiTransferFake) LakupandaiTarikTunai(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) (model.Transaction, error) {
	return model.Transaction{}, nil
}

func (f *lakupandaiTransferFake) ProfitLossReport(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func (f *lakupandaiTransferFake) ProfitLossReportByOrg(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func (f *lakupandaiTransferFake) LakupandaiTransfer(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) error {
	f.transferCalls++
	return nil
}

func TestLakupandaiTarikTunai_adminFeeRequiresCash(t *testing.T) {
	f := &lakupandaiTransferFake{destKind: "ppob"}
	svc := New(f)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	_, err := svc.LakupandaiTarikTunai(ctx, LakupandaiTarikInput{
		LakupandaiSourceID: "agent",
		Amount:             decimal.NewFromInt(100_000),
		AdminFee:           decimal.NewFromInt(3_000),
	})
	if err == nil {
		t.Fatal("expected error when admin fee without kas")
	}
}

func TestLakupandaiTransfer_ppobDest(t *testing.T) {
	f := &lakupandaiTransferFake{destKind: "ppob"}
	svc := New(f)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	err := svc.LakupandaiTransfer(ctx, LakupandaiTransferInput{
		BankSourceID:       "dest",
		LakupandaiSourceID: "agent",
		Amount:             decimal.NewFromInt(100_000),
	})
	if err != nil {
		t.Fatal(err)
	}
	if f.transferCalls != 1 {
		t.Fatalf("expected transfer, calls=%d", f.transferCalls)
	}
}

func TestLakupandaiTransfer_rejectsCashDest(t *testing.T) {
	f := &lakupandaiTransferFake{destKind: "cash"}
	svc := New(f)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	err := svc.LakupandaiTransfer(ctx, LakupandaiTransferInput{
		BankSourceID:       "dest",
		LakupandaiSourceID: "agent",
		Amount:             decimal.NewFromInt(100_000),
	})
	if err == nil {
		t.Fatal("expected error for cash dest")
	}
}