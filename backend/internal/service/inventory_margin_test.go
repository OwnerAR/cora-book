package service

import (
	"testing"

	"github.com/shopspring/decimal"
)

func TestActVoucherMarginExample(t *testing.T) {
	blank := decimal.NewFromInt(500)
	ppob := decimal.NewFromInt(8000)
	sell := decimal.NewFromInt(10000)
	totalCost := blank.Add(ppob)
	margin := sell.Sub(totalCost)
	if !margin.Equal(decimal.NewFromInt(1500)) {
		t.Fatalf("expected margin 1500, got %s", margin)
	}
}