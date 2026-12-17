package model

type TransactionSaleContext struct {
	Kind         string `json:"kind,omitempty"`
	ItemName     string `json:"itemName"`
	ProfileName  string `json:"profileName,omitempty"`
	SupplierName string `json:"supplierName,omitempty"`
	Qty          int    `json:"qty,omitempty"`
}

const SaleContextKindConsignmentSale = "consignment_sale"
const SaleContextKindConsignmentSettle = "consignment_settle"