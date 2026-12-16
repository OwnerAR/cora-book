package repository

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

// Consignment sale records full customer payment to kas (amount=modal, fee=commission).
// Settle pays modal back to supplier; net kas change equals commission only.
func TestConsignmentSaleAndSettle_expectedBalanceLegs(t *testing.T) {
	saleAmount := decimal.NewFromInt(100_000)
	commission := decimal.NewFromInt(10_000)
	modal := saleAmount.Sub(commission)

	saleIn := TransactionBalanceDelta("in", "consignment", model.SourceMenuTitipJual, modal, commission)
	settleOut := TransactionBalanceDelta("out", "consignment", model.SourceMenuTitipJual, modal, decimal.Zero)
	net := saleIn.Add(settleOut)

	if !saleIn.Equal(saleAmount) {
		t.Fatalf("sale in delta want %s got %s", saleAmount, saleIn)
	}
	if !settleOut.Equal(modal.Neg()) {
		t.Fatalf("settle out delta want %s got %s", modal.Neg(), settleOut)
	}
	if !net.Equal(commission) {
		t.Fatalf("net kas after settle want commission %s got %s", commission, net)
	}

	// Legacy bug: inflow was commission-only — settling modal made kas deeply negative.
	legacySaleIn := TransactionBalanceDelta("in", "consignment", model.SourceMenuTitipJual, commission, decimal.Zero)
	legacyNet := legacySaleIn.Add(settleOut)
	wantLegacyBug := saleAmount.Neg().Add(commission.Mul(decimal.NewFromInt(2)))
	if !legacyNet.Equal(wantLegacyBug) {
		t.Fatalf("legacy bug net %s want %s", legacyNet, wantLegacyBug)
	}
}