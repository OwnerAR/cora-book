package service

import (
	"context"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

type consignmentDeleteRepo struct {
	fakeRepo
	stock       model.ConsignmentStock
	openPayable bool
	deleted     bool
}

func (r *consignmentDeleteRepo) GetConsignmentStock(_ context.Context, _, id string) (model.ConsignmentStock, error) {
	if r.stock.ID != id {
		return model.ConsignmentStock{}, repository.ErrNotFound
	}
	return r.stock, nil
}

func (r *consignmentDeleteRepo) HasOpenConsignmentPayableForStock(context.Context, string, string) (bool, error) {
	return r.openPayable, nil
}

func (r *consignmentDeleteRepo) DeleteConsignmentStock(context.Context, string, string) error {
	r.deleted = true
	return nil
}

func TestDeleteConsignmentStock_rejectsPositiveQty(t *testing.T) {
	svc := New(&consignmentDeleteRepo{stock: model.ConsignmentStock{ID: "s1", Qty: 2}})
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	err := svc.DeleteConsignmentStock(ctx, "s1")
	if err == nil || err.Error() != "hanya baris stok habis yang bisa dihapus" {
		t.Fatalf("expected qty guard, got %v", err)
	}
}

func TestDeleteConsignmentStock_rejectsOpenPayable(t *testing.T) {
	svc := New(&consignmentDeleteRepo{
		stock:       model.ConsignmentStock{ID: "s1", Qty: 0},
		openPayable: true,
	})
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	err := svc.DeleteConsignmentStock(ctx, "s1")
	if err == nil || err.Error() != "masih ada hutang modal — setor atau selesaikan dulu" {
		t.Fatalf("expected open payable guard, got %v", err)
	}
}

func TestDeleteConsignmentStock_okWhenEmptyNoOpen(t *testing.T) {
	repo := &consignmentDeleteRepo{stock: model.ConsignmentStock{ID: "s1", Qty: 0}}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{CabangID: "b1"})
	if err := svc.DeleteConsignmentStock(ctx, "s1"); err != nil {
		t.Fatal(err)
	}
	if !repo.deleted {
		t.Fatal("expected delete called")
	}
}