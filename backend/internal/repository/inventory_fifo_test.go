package repository

import (
	"testing"

	"github.com/shopspring/decimal"
)

func TestComputeFifoTotalCost_multiBatch(t *testing.T) {
	rows := []fifoBatchRow{
		{qtyRemaining: 2, unitCost: decimal.NewFromInt(500)},
		{qtyRemaining: 5, unitCost: decimal.NewFromInt(600)},
	}
	total, err := computeFifoTotalCost(rows, 3)
	if err != nil {
		t.Fatal(err)
	}
	// 2*500 + 1*600 = 1600
	want := decimal.NewFromInt(1600)
	if !total.Equal(want) {
		t.Fatalf("got %s want %s", total, want)
	}
}

func TestComputeFifoTotalCost_insufficient(t *testing.T) {
	rows := []fifoBatchRow{{qtyRemaining: 1, unitCost: decimal.NewFromInt(100)}}
	_, err := computeFifoTotalCost(rows, 2)
	if err == nil {
		t.Fatal("expected error")
	}
}