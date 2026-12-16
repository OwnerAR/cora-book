package repository

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

// Split inflow records exactly two transaction rows per request (modal out + inflow in).
// This test guards the expected balance legs so void reversal stays symmetric.
func TestSplitInflow_expectedBalanceLegs(t *testing.T) {
	buyAmount := decimal.NewFromInt(75000)
	fee := decimal.NewFromInt(285)

	outLeg := TransactionBalanceDelta("out", "pulsa", model.SourceMenuCatat, buyAmount, decimal.Zero)
	inLeg := TransactionBalanceDelta("in", "pulsa", model.SourceMenuCatat, buyAmount, fee)

	if !outLeg.Equal(buyAmount.Neg()) {
		t.Fatalf("out leg delta %s", outLeg)
	}
	if !inLeg.Equal(buyAmount.Add(fee)) {
		t.Fatalf("in leg delta %s", inLeg)
	}
}