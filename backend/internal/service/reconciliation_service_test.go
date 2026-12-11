package service

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func TestSaveReconciliationStated_rejectsNegativeStated(t *testing.T) {
	svc := New(fakeRepo{})
	err := svc.SaveReconciliationStated(ctxWithBranch("b1"), "b1", "2026-03-11", []model.ReconciliationStatedEntry{
		{BalanceSourceID: "s1", StatedBalance: decimal.NewFromInt(-1)},
	})
	if err == nil || err.Error() != "saldo riil tidak boleh negatif" {
		t.Fatalf("got %v", err)
	}
}