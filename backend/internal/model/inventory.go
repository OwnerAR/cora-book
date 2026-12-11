package model

import (
	"time"

	"github.com/shopspring/decimal"
)

const ProductTypeActVoucherFisik = "act_voucher_fisik"
const ProductTypeVoucherReadySale = "voucher_ready_sale"
const ProductTypeAccessorySale = "accessory"
const ProductTypeFuelPurchase = "fuel_purchase"
const ProductTypeFuelRetailSale = "fuel_retail"
const VariantTypeFuelRetail = "fuel_retail"

func VariantUsesFIFO(variantType string) bool {
	return variantType == "voucher_ready" || variantType == "accessory" || variantType == VariantTypeFuelRetail
}

type ProductVariant struct {
	ID               string          `json:"id"`
	Name             string          `json:"name"`
	Provider         string          `json:"provider"`
	VariantType      string          `json:"variantType"`
	CostPrice        decimal.Decimal `json:"costPrice"`
	DefaultSellPrice decimal.Decimal `json:"defaultSellPrice,omitempty"`
	IsActive         bool            `json:"isActive"`
}

type StockLevel struct {
	VariantID   string `json:"variantId"`
	VariantName string `json:"variantName,omitempty"`
	BranchID    string `json:"branchId"`
	Qty         int    `json:"qty"`
}

type StockBatch struct {
	ID           string          `json:"id"`
	VariantID    string          `json:"variantId"`
	VariantName  string          `json:"variantName,omitempty"`
	BranchID     string          `json:"branchId"`
	QtyRemaining int             `json:"qtyRemaining"`
	UnitCost     decimal.Decimal `json:"unitCost"`
	ReceivedAt   time.Time       `json:"receivedAt"`
	Note         string          `json:"note,omitempty"`
}

type ActivationProfile struct {
	ID                string          `json:"id"`
	Name              string          `json:"name"`
	Provider          string          `json:"provider"`
	BlankVariantID    string          `json:"blankVariantId"`
	BlankVariantName  string          `json:"blankVariantName,omitempty"`
	DefaultPpobAmount decimal.Decimal `json:"defaultPpobAmount"`
	DefaultSellPrice  decimal.Decimal `json:"defaultSellPrice,omitempty"`
	IsActive          bool            `json:"isActive"`
}

type VoucherSale struct {
	ID             string          `json:"id"`
	SaleGroupID    string          `json:"saleGroupId"`
	Kind           string          `json:"kind"`
	BlankCost      decimal.Decimal `json:"blankCost,omitempty"`
	PpobAmount     decimal.Decimal `json:"ppobAmount,omitempty"`
	ReadyCost      decimal.Decimal `json:"readyCost,omitempty"`
	TotalCost      decimal.Decimal `json:"totalCost"`
	SellAmount     decimal.Decimal `json:"sellAmount"`
	Margin         decimal.Decimal `json:"margin"`
	Qty            int             `json:"qty"`
	Note           string          `json:"note,omitempty"`
	CreatedAt      time.Time       `json:"createdAt"`
	ProfileName    string          `json:"profileName,omitempty"`
	ReadyVariant   string          `json:"readyVariantName,omitempty"`
}