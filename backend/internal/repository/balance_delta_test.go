package repository

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func TestVoidStatusOnly_restoresBalanceOnce(t *testing.T) {
	amt := decimal.NewFromInt(1000)
	saleOut := TransactionBalanceDelta("out", "pulsa", model.SourceMenuCatat, amt, decimal.Zero)

	// Batalkan benar: baris asal voided (tidak dihitung), tanpa koreksi_batal aktif.
	activeAfterVoid := decimal.Zero
	changeCorrect := activeAfterVoid.Sub(saleOut)
	if !changeCorrect.Equal(amt) {
		t.Fatalf("correct void should restore %+v once, change %s", amt, changeCorrect)
	}

	// Bug lama: koreksi_batal IN masih aktif.
	activeAfterWrongVoid := TransactionBalanceDelta("in", "pulsa", model.SourceMenuCatat, amt, decimal.Zero)
	changeWrong := activeAfterWrongVoid.Sub(saleOut)
	double := amt.Mul(decimal.NewFromInt(2))
	if !changeWrong.Equal(double) {
		t.Fatalf("double void bug change %s want %s", changeWrong, double)
	}
}
