package service

import (
	"context"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type targetBalanceFake struct {
	fakeRepo
	current decimal.Decimal
	lastIn  model.CreateTransactionInput
}

func (f *targetBalanceFake) CurrentBalance(context.Context, string) (decimal.Decimal, error) {
	return f.current, nil
}

func (f *targetBalanceFake) CreateTransaction(_ context.Context, in model.CreateTransactionInput) (model.Transaction, error) {
	f.lastIn = in
	return model.Transaction{}, nil
}

func TestSetTargetBalancePositiveDelta(t *testing.T) {
	f := &targetBalanceFake{current: decimal.NewFromInt(1000)}
	svc := New(f)
	_, err := svc.SetTargetBalance(context.Background(), "id", decimal.NewFromInt(1500), "")
	if err != nil {
		t.Fatal(err)
	}
	if f.lastIn.Direction != "in" || !f.lastIn.Amount.Equal(decimal.NewFromInt(500)) {
		t.Fatalf("unexpected adjustment: %+v", f.lastIn)
	}
	if f.lastIn.ProductType != model.ProductTypePenyesuaian {
		t.Fatal("expected penyesuaian product type")
	}
}

func TestSetTargetBalanceZeroDelta(t *testing.T) {
	f := &targetBalanceFake{current: decimal.NewFromInt(1000)}
	svc := New(f)
	_, err := svc.SetTargetBalance(context.Background(), "id", decimal.NewFromInt(1000), "")
	if err == nil {
		t.Fatal("expected error when already at target")
	}
}