package model_test

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
)

func TestInflowFeeAddsToBalance_jualStokGrossIn(t *testing.T) {
	types := []string{
		model.ProductTypeActVoucherFisik,
		model.ProductTypeVoucherReadySale,
		model.ProductTypeAccessorySale,
		model.ProductTypeFuelRetailSale,
	}
	for _, pt := range types {
		if model.InflowFeeAddsToBalance(pt, model.SourceMenuJualStok) {
			t.Fatalf("%s jual_stok should not add fee to balance", pt)
		}
	}
	if !model.InflowFeeAddsToBalance("pulsa", model.SourceMenuCatat) {
		t.Fatal("catat split in should add fee")
	}
	if !model.InflowFeeAddsToBalance("consignment", model.SourceMenuTitipJual) {
		t.Fatal("titip jual in should add fee")
	}
}