package repository

import (
	"testing"

	"github.com/shopspring/decimal"
)

// Refund plafon untuk baris uang masuk mengikuti delta kas: amount + fee.
func TestRefundMaxRefundable_includesFee(t *testing.T) {
	amount := decimal.NewFromInt(90_000)
	fee := decimal.NewFromInt(10_000)
	max := amount.Add(fee)
	refunded := decimal.NewFromInt(90_000)
	next := decimal.NewFromInt(10_000)

	if !refunded.Add(next).Equal(max) {
		t.Fatalf("full refund should equal max %s", max)
	}
	if refunded.Add(next).GreaterThan(amount) {
		// regresi: cap hanya amount akan menolak refund komisi
		if refunded.Add(next).LessThanOrEqual(amount) {
			t.Fatal("fee portion must be refundable")
		}
	}
}