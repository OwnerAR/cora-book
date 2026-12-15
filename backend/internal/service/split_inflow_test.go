package service

import (
	"context"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type splitFakeRepo struct {
	fakeRepo
	split bool
}

func (s *splitFakeRepo) CreateSplitInflowTransaction(
	context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, string, string,
) (model.Transaction, error) {
	s.split = true
	return model.Transaction{ID: "tx-in", Direction: "in"}, nil
}

func TestCreateTransaction_splitInflow(t *testing.T) {
	repo := &splitFakeRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	_, err := svc.CreateTransaction(ctx, model.CreateTransactionInput{
		BalanceSourceID: "cash",
		ModalSourceID:   "ppob",
		InflowSourceID:  "cash",
		Direction:       "in",
		ProductType:     "pulsa",
		Amount:          decimal.NewFromInt(50000),
		Fee:             decimal.NewFromInt(2000),
	})
	if err != nil {
		t.Fatal(err)
	}
	if !repo.split {
		t.Fatal("expected split inflow")
	}
}

type singleInflowFakeRepo struct {
	fakeRepo
	split        bool
	createdSingle bool
}

func (s *singleInflowFakeRepo) CreateTransaction(
	context.Context, model.CreateTransactionInput,
) (model.Transaction, error) {
	s.createdSingle = true
	return model.Transaction{ID: "tx-single", Direction: "in"}, nil
}

func (s *singleInflowFakeRepo) CreateSplitInflowTransaction(
	context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, string, string,
) (model.Transaction, error) {
	s.split = true
	return model.Transaction{ID: "tx-in", Direction: "in"}, nil
}

func TestCreateTransaction_simpleInflowNoSplit(t *testing.T) {
	repo := &singleInflowFakeRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	_, err := svc.CreateTransaction(ctx, model.CreateTransactionInput{
		BalanceSourceID: "cash",
		Direction:       "in",
		ProductType:     "lainnya",
		Amount:          decimal.NewFromInt(100000),
		Fee:             decimal.Zero,
	})
	if err != nil {
		t.Fatal(err)
	}
	if repo.split {
		t.Fatal("expected single create, not split")
	}
	if !repo.createdSingle {
		t.Fatal("expected CreateTransaction on repo")
	}
}

func TestCreateTransaction_sameSourceNoSplit(t *testing.T) {
	repo := &singleInflowFakeRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	_, err := svc.CreateTransaction(ctx, model.CreateTransactionInput{
		BalanceSourceID: "cash",
		ModalSourceID:   "cash",
		InflowSourceID:  "cash",
		Direction:       "in",
		ProductType:     "pulsa",
		Amount:          decimal.NewFromInt(50000),
		Fee:             decimal.Zero,
	})
	if err != nil {
		t.Fatal(err)
	}
	if repo.split {
		t.Fatal("same modal and inflow must not split")
	}
}

func TestCreateTransaction_splitInflow_buyInvalid(t *testing.T) {
	svc := New(fakeRepo{})
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	_, err := svc.CreateTransaction(ctx, model.CreateTransactionInput{
		BalanceSourceID: "cash",
		ModalSourceID:   "ppob",
		InflowSourceID:  "cash",
		Direction:       "in",
		ProductType:     "pulsa",
		Amount:          decimal.NewFromInt(1000),
		Fee:             decimal.NewFromInt(2000),
	})
	if err == nil {
		t.Fatal("expected error when fee >= amount")
	}
}