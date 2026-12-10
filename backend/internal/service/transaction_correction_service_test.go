package service

import (
	"context"
	"errors"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type correctionRecordingRepo struct {
	fakeRepo
	voidReason string
	refundAmt  decimal.Decimal
}

func (c *correctionRecordingRepo) VoidTransactionGroup(_ context.Context, _, _, _, reason string) (model.TransactionCorrectionResult, error) {
	c.voidReason = reason
	return model.TransactionCorrectionResult{
		Corrections: []model.Transaction{{ID: "rev-1", ProductType: model.ProductTypeKoreksiBatal}},
		Voided:      []model.Transaction{{ID: "tx-1", Status: model.TransactionStatusVoided}},
	}, nil
}

func (c *correctionRecordingRepo) RefundTransaction(_ context.Context, _, _, _ string, amount decimal.Decimal, _, _ string) (model.TransactionCorrectionResult, error) {
	c.refundAmt = amount
	ref := model.Transaction{ID: "ref-1", ProductType: model.ProductTypeKoreksiRefund, Amount: amount}
	return model.TransactionCorrectionResult{Corrections: []model.Transaction{ref}, Refund: &ref}, nil
}

func ctxWithBranch(branchID string) context.Context {
	return auth.WithUser(context.Background(), model.User{ID: "u1", CabangID: branchID, Role: "admin"})
}

func TestVoidTransaction_delegatesToRepo(t *testing.T) {
	repo := &correctionRecordingRepo{}
	svc := New(repo)
	res, err := svc.VoidTransaction(ctxWithBranch("b1"), "tx-1", "salah input")
	if err != nil {
		t.Fatal(err)
	}
	if repo.voidReason != "salah input" {
		t.Fatalf("reason %q", repo.voidReason)
	}
	if len(res.Corrections) != 1 || len(res.Voided) != 1 {
		t.Fatalf("unexpected result: %+v", res)
	}
}

func TestVoidTransaction_requiresSession(t *testing.T) {
	svc := New(fakeRepo{})
	_, err := svc.VoidTransaction(context.Background(), "tx-1", "x")
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestRefundTransaction_partialAmount(t *testing.T) {
	repo := &correctionRecordingRepo{}
	svc := New(repo)
	amt := decimal.NewFromInt(5000)
	_, err := svc.RefundTransaction(ctxWithBranch("b1"), "in-1", amt, "", "", "")
	if err != nil {
		t.Fatal(err)
	}
	if !repo.refundAmt.Equal(amt) {
		t.Fatalf("got %s", repo.refundAmt)
	}
}

type voidErrRepo struct {
	fakeRepo
	err error
}

func (v voidErrRepo) VoidTransactionGroup(context.Context, string, string, string, string) (model.TransactionCorrectionResult, error) {
	return model.TransactionCorrectionResult{}, v.err
}

func TestVoidTransaction_surfacesRepoError(t *testing.T) {
	want := errors.New("transaksi sudah dibatalkan")
	svc := New(voidErrRepo{err: want})
	_, err := svc.VoidTransaction(ctxWithBranch("b1"), "tx", "alasannya cukup panjang")
	if !errors.Is(err, want) {
		t.Fatalf("got %v", err)
	}
}