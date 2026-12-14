package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

type correctionRecordingRepo struct {
	fakeRepo
	voidReason      string
	refundAmt       decimal.Decimal
	reqBranchID     string
	reqTxID         string
	reqRequesterID  string
	reqType         string
	reqRefundAmount *decimal.Decimal
	reqReason       string
	pagedBranchID   string
	pagedSearch     string
	pagedPage       int
	pagedLimit      int
	groupBranchID   string
	groupTxID       string
}

func (c *correctionRecordingRepo) VoidTransactionGroup(_ context.Context, _, _, _, reason string) (model.TransactionCorrectionResult, error) {
	c.voidReason = reason
	return model.TransactionCorrectionResult{
		Voided: []model.Transaction{{ID: "tx-1", Status: model.TransactionStatusVoided}},
	}, nil
}

func (c *correctionRecordingRepo) RefundTransaction(_ context.Context, _, _, _ string, amount decimal.Decimal, _, _ string) (model.TransactionCorrectionResult, error) {
	c.refundAmt = amount
	ref := model.Transaction{ID: "ref-1", ProductType: model.ProductTypeKoreksiRefund, Amount: amount}
	return model.TransactionCorrectionResult{Corrections: []model.Transaction{ref}, Refund: &ref}, nil
}

func (c *correctionRecordingRepo) RequestTransactionCorrection(_ context.Context, branchID, transactionID, requesterID, requestType string, refundAmount *decimal.Decimal, reason string) error {
	c.reqBranchID = branchID
	c.reqTxID = transactionID
	c.reqRequesterID = requesterID
	c.reqType = requestType
	c.reqRefundAmount = refundAmount
	c.reqReason = reason
	return nil
}

func (c *correctionRecordingRepo) ListTransactionsPaginated(_ context.Context, branchID string, _, _ *time.Time, search string, page, limit int) (model.PaginatedTransactions, error) {
	c.pagedBranchID = branchID
	c.pagedSearch = search
	c.pagedPage = page
	c.pagedLimit = limit
	return model.PaginatedTransactions{
		Transactions: []model.Transaction{{ID: "tx-1"}},
		Total:        1,
		Page:         page,
		Limit:        limit,
		TotalPages:   1,
	}, nil
}

func (c *correctionRecordingRepo) ListTransactionGroup(_ context.Context, branchID, transactionID string) ([]model.Transaction, error) {
	c.groupBranchID = branchID
	c.groupTxID = transactionID
	return []model.Transaction{{ID: transactionID}}, nil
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
	if len(res.Corrections) != 0 || len(res.Voided) != 1 {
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

func TestRequestTransactionCorrection_requiresReason(t *testing.T) {
	repo := &correctionRecordingRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{ID: "op-1", CabangID: "b1", Role: "operator"})

	if err := svc.RequestTransactionCorrection(ctx, "tx-1", model.CorrectionRequestTypeVoid, nil, "   "); err == nil {
		t.Fatal("expected empty reason to fail")
	}
	if repo.reqTxID != "" {
		t.Fatalf("expected repo not to be called when reason is empty")
	}
}

func TestRequestTransactionCorrection_validatesTypeAndRefundAmount(t *testing.T) {
	repo := &correctionRecordingRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{ID: "op-1", CabangID: "b1", Role: "operator"})

	if err := svc.RequestTransactionCorrection(ctx, "tx-1", "delete", nil, "salah catat"); err == nil {
		t.Fatal("expected invalid type error")
	}

	zero := decimal.Zero
	if err := svc.RequestTransactionCorrection(ctx, "tx-1", model.CorrectionRequestTypeRefund, &zero, "pelanggan batal"); err == nil {
		t.Fatal("expected non-positive refund amount error")
	}

	amt := decimal.NewFromInt(15000)
	if err := svc.RequestTransactionCorrection(ctx, "tx-1", model.CorrectionRequestTypeRefund, &amt, "  pelanggan retur  "); err != nil {
		t.Fatal(err)
	}
	if repo.reqBranchID != "b1" || repo.reqRequesterID != "op-1" || repo.reqReason != "pelanggan retur" || !repo.reqRefundAmount.Equal(amt) {
		t.Fatalf("unexpected repo args: %+v", repo)
	}
}

func TestListTransactionsPaginatedAndGroup_scopedToBranch(t *testing.T) {
	repo := &correctionRecordingRepo{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{ID: "op-1", CabangID: "branch-7", Role: "operator"})

	res, err := svc.ListTransactionsPaginated(ctx, nil, nil, "pulsa", 2, 50)
	if err != nil {
		t.Fatal(err)
	}
	if repo.pagedBranchID != "branch-7" || repo.pagedSearch != "pulsa" || repo.pagedPage != 2 || repo.pagedLimit != 50 || len(res.Transactions) != 1 {
		t.Fatalf("unexpected paged result: %+v, repo: %+v", res, repo)
	}

	group, err := svc.ListTransactionGroup(ctx, "tx-9")
	if err != nil {
		t.Fatal(err)
	}
	if repo.groupBranchID != "branch-7" || repo.groupTxID != "tx-9" || len(group) != 1 {
		t.Fatalf("unexpected group result: %+v, repo: %+v", group, repo)
	}
}