package repository

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func TestJualStok_inflowFeeExcludedFromBalance(t *testing.T) {
	sell := decimal.NewFromInt(22_000)
	margin := decimal.NewFromInt(2_373)

	inKas := TransactionBalanceDelta(
		"in",
		model.ProductTypeActVoucherFisik,
		model.SourceMenuJualStok,
		sell,
		margin,
	)
	if !inKas.Equal(sell) {
		t.Fatalf("kas in delta want %s got %s", sell, inKas)
	}

	outPPOB := decimal.NewFromInt(19_127)
	outLeg := TransactionBalanceDelta(
		"out",
		model.ProductTypeActVoucherFisik,
		model.SourceMenuJualStok,
		outPPOB,
		decimal.Zero,
	)
	if !outLeg.Equal(outPPOB.Neg()) {
		t.Fatalf("ppob out delta want %s got %s", outPPOB.Neg(), outLeg)
	}
}