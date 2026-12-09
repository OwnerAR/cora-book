package service

import (
	"context"
	"errors"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

type branchLoanFake struct {
	fakeRepo
	disburseErr error
	lastDisburse model.BranchLoanDisburseInput
}

func (f *branchLoanFake) DisburseBranchLoan(_ context.Context, in model.BranchLoanDisburseInput) (model.BranchLoan, error) {
	f.lastDisburse = in
	if f.disburseErr != nil {
		return model.BranchLoan{}, f.disburseErr
	}
	return model.BranchLoan{ID: "loan-1", Status: "open"}, nil
}

func TestCreateBranchLoanPassesUser(t *testing.T) {
	f := &branchLoanFake{}
	svc := New(f)
	ctx := auth.WithUser(context.Background(), model.User{ID: "u1", CabangID: "b1"})
	amt := decimal.NewFromInt(50000)
	_, err := svc.CreateBranchLoan(ctx, CreateBranchLoanInput{
		FromBranchID:        "b1",
		ToBranchID:          "b2",
		FromBalanceSourceID: "s1",
		ToBalanceSourceID:   "s2",
		Amount:              amt,
	})
	if err != nil {
		t.Fatal(err)
	}
	if f.lastDisburse.CreatedByUserID != "u1" {
		t.Fatalf("expected created by u1, got %q", f.lastDisburse.CreatedByUserID)
	}
}

type settleFailFake struct {
	fakeRepo
}

func (settleFailFake) SettleBranchLoan(context.Context, string, string, string, string) (model.BranchLoan, error) {
	return model.BranchLoan{}, repository.ErrNotFound
}

func TestSettleBranchLoanNotFound(t *testing.T) {
	svc := New(settleFailFake{})
	_, err := svc.SettleBranchLoan(context.Background(), "x", SettleBranchLoanInput{})
	if !errors.Is(err, repository.ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
}