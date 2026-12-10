package repository

import (
	"testing"

	"github.com/shopspring/decimal"
)

func TestTransactionBalanceDelta_splitLegsNetZeroAfterVoid(t *testing.T) {
	buy := decimal.NewFromInt(75000)
	fee := decimal.NewFromInt(285)

	outPPOB := TransactionBalanceDelta("out", buy, decimal.Zero)
	inKas := TransactionBalanceDelta("in", buy, fee)

	revInPPOB := TransactionBalanceDelta("in", buy, decimal.Zero)
	revOutKas := TransactionBalanceDelta("out", buy, fee)

	if !outPPOB.Add(revInPPOB).IsZero() {
		t.Fatalf("PPOB net after void: %s", outPPOB.Add(revInPPOB))
	}
	if !inKas.Add(revOutKas).IsZero() {
		t.Fatalf("Kas net after void: %s", inKas.Add(revOutKas))
	}
}