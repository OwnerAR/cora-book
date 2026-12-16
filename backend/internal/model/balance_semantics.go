package model

// InflowFeeAddsToBalance reports whether fee is additive cash on direction=in.
// Jual stok stores full sell price in amount and margin in fee for reports only.
func InflowFeeAddsToBalance(productType, sourceMenu string) bool {
	if sourceMenu != SourceMenuJualStok {
		return true
	}
	switch productType {
	case ProductTypeActVoucherFisik,
		ProductTypeVoucherReadySale,
		ProductTypeAccessorySale,
		ProductTypeFuelRetailSale:
		return false
	default:
		return true
	}
}

// JualStokGrossInflowProductTypesSQL matches InflowFeeAddsToBalance for balance delta SQL.
const JualStokGrossInflowProductTypesSQL = `'act_voucher_fisik', 'voucher_ready_sale', 'accessory', 'fuel_retail'`