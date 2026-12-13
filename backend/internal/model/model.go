package model

import (
	"time"

	"github.com/shopspring/decimal"
)

type BalanceSource struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Kind     string `json:"kind"`
	Provider string `json:"provider,omitempty"`
}

type Transaction struct {
	ID                string          `json:"id"`
	TransactionNumber int64           `json:"transactionNumber,omitempty"`
	BalanceSourceID   string          `json:"balanceSourceId"`
	BalanceSource   string          `json:"balanceSourceName,omitempty"`
	Direction       string          `json:"direction"`
	ProductType     string          `json:"productType"`
	Amount          decimal.Decimal `json:"amount"`
	Fee             decimal.Decimal `json:"fee"`
	ExternalRef     string          `json:"externalRef,omitempty"`
	Note            string          `json:"note,omitempty"`
	CreatedAt       time.Time       `json:"createdAt"`
	Status          string          `json:"status,omitempty"`
	SaleGroupID     string          `json:"saleGroupId,omitempty"`
	VoidedAt        *time.Time      `json:"voidedAt,omitempty"`
}

type TransactionCorrectionResult struct {
	Corrections []Transaction `json:"corrections"`
	Voided      []Transaction `json:"voided,omitempty"`
	Refund      *Transaction  `json:"refund,omitempty"`
}

type Notification struct {
	ID            string     `json:"id"`
	EventType     string     `json:"eventType"`
	Title         string     `json:"title"`
	Message       string     `json:"message"`
	TransactionID string     `json:"transactionId,omitempty"`
	CreatedAt     time.Time  `json:"createdAt"`
	ReadAt        *time.Time `json:"readAt,omitempty"`
}

type NotificationList struct {
	Notifications []Notification `json:"notifications"`
	UnreadCount   int            `json:"unreadCount"`
}

type BalanceSummary struct {
	BalanceSourceID   string          `json:"balanceSourceId"`
	BalanceSourceName string          `json:"balanceSourceName"`
	Provider          string          `json:"provider,omitempty"`
	Kind              string          `json:"kind"`
	Balance           decimal.Decimal `json:"balance"`
}

type DailyReport struct {
	Date               string          `json:"date"`
	TotalIn            decimal.Decimal `json:"totalIn"`
	TotalOut           decimal.Decimal `json:"totalOut"`
	TotalFee           decimal.Decimal `json:"totalFee"`
	TransactionCount   int             `json:"transactionCount"`
	AdjustmentCount    int             `json:"adjustmentCount,omitempty"`
}

type BalanceSourceAdmin struct {
	ID              string          `json:"id"`
	Name            string          `json:"name"`
	Kind            string          `json:"kind"`
	Provider        string          `json:"provider,omitempty"`
	OpeningBalance  decimal.Decimal `json:"openingBalance"`
	CurrentBalance  decimal.Decimal `json:"currentBalance"`
}

type ReconciliationOverviewRow struct {
	BranchID      string `json:"branchId"`
	BranchName    string `json:"branchName"`
	NegativeCount int    `json:"negativeCount"`
	VarianceCount int    `json:"varianceCount"`
}

type ReconciliationAccountRow struct {
	BalanceSourceID string           `json:"balanceSourceId"`
	Name            string           `json:"name"`
	Kind            string           `json:"kind"`
	ComputedBalance decimal.Decimal  `json:"computedBalance"`
	StatedBalance   *decimal.Decimal `json:"statedBalance,omitempty"`
	Variance        *decimal.Decimal `json:"variance,omitempty"`
	Note            string           `json:"note,omitempty"`
	IsNegative      bool             `json:"isNegative"`
}

type ReconciliationStatedEntry struct {
	BalanceSourceID string          `json:"balanceSourceId"`
	StatedBalance   decimal.Decimal `json:"statedBalance"`
	Note            string          `json:"note,omitempty"`
}

type ReportSummaryDay struct {
	Date             string          `json:"date"`
	TotalIn          decimal.Decimal `json:"totalIn"`
	TotalOut         decimal.Decimal `json:"totalOut"`
	TotalFee         decimal.Decimal `json:"totalFee"`
	TransactionCount int             `json:"transactionCount"`
}

const ProductTypePenyesuaian = "penyesuaian_saldo"
const ProductTypeSaldoAwal = "saldo_awal"
const ProductTypePinjamanAntarCabang = "pinjaman_antar_cabang"
const ProductTypeKoreksiBatal = "koreksi_batal"
const ProductTypeKoreksiRefund = "koreksi_refund"

const TransactionStatusActive = "active"
const TransactionStatusVoided = "voided"

type CreateTransactionInput struct {
	BranchID         string
	BalanceSourceID  string
	ModalSourceID    string
	InflowSourceID   string
	Direction        string
	ProductType      string
	Amount           decimal.Decimal
	Fee              decimal.Decimal
	ExternalRef      string
	Note             string
}

type ConsignmentStock struct {
	ID           string    `json:"id"`
	BranchID     string    `json:"branchId"`
	SupplierName string    `json:"supplierName"`
	ProductName  string    `json:"productName"`
	Qty          int       `json:"qty"`
	Note         string    `json:"note,omitempty"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

// ProductType daftar jenis layanan konter (ubah di sini + productTypeHints di web).
type ProductType struct {
	Value string `json:"value"`
	Label string `json:"label"`
}

var ProductTypes = []ProductType{
	{Value: "pulsa", Label: "Pulsa"},
	{Value: "data", Label: "Paket data"},
	{Value: "token_pln", Label: "Token PLN"},
	{Value: "bill_payment", Label: "Bayar tagihan"},
	{Value: "ewallet_topup", Label: "Top-up e-wallet"},
	{Value: "accessory", Label: "Aksesoris"},
	{Value: "fuel_retail", Label: "Bensin eceran"},
	{Value: "fuel_purchase", Label: "Beli stok bensin"},
	{Value: "transfer", Label: "Jasa transfer"},
	{Value: "cash_withdrawal", Label: "Tarik tunai"},
	{Value: "consignment", Label: "Titip jual"},
	{Value: "other", Label: "Lainnya"},
}

type ConsignmentPayable struct {
	ID                        string          `json:"id"`
	BranchID                  string          `json:"branchId"`
	SupplierName              string          `json:"supplierName"`
	ItemNote                  string          `json:"itemNote"`
	SaleAmount                decimal.Decimal `json:"saleAmount"`
	Commission                decimal.Decimal `json:"commission"`
	ModalAmount               decimal.Decimal `json:"modalAmount"`
	Status                    string          `json:"status"`
	SaleTransactionID         string          `json:"saleTransactionId,omitempty"`
	SettlementTransactionID   string          `json:"settlementTransactionId,omitempty"`
	ConsignmentStockID        string          `json:"consignmentStockId,omitempty"`
	CreatedAt                 time.Time       `json:"createdAt"`
	SettledAt                 *time.Time      `json:"settledAt,omitempty"`
}

type BranchLoanDisburseInput struct {
	FromBranchID        string
	ToBranchID          string
	FromBalanceSourceID string
	ToBalanceSourceID   string
	Amount              decimal.Decimal
	ExternalRef         string
	Note                string
	CreatedByUserID     string
}

type BranchLoan struct {
	ID                      string          `json:"id"`
	FromBranchID            string          `json:"fromBranchId"`
	FromBranchName          string          `json:"fromBranchName"`
	ToBranchID              string          `json:"toBranchId"`
	ToBranchName            string          `json:"toBranchName"`
	FromBalanceSourceID     string          `json:"fromBalanceSourceId"`
	FromBalanceSourceName   string          `json:"fromBalanceSourceName"`
	ToBalanceSourceID       string          `json:"toBalanceSourceId"`
	ToBalanceSourceName     string          `json:"toBalanceSourceName"`
	Amount                  decimal.Decimal `json:"amount"`
	ExternalRef             string          `json:"externalRef,omitempty"`
	Note                    string          `json:"note,omitempty"`
	Status                  string          `json:"status"`
	CreatedAt               time.Time       `json:"createdAt"`
	SettledAt               *time.Time      `json:"settledAt,omitempty"`
}

type FeeRecommendation struct {
	ID              string          `json:"id"`
	ProductType     string          `json:"productType"`
	AmountMin       decimal.Decimal `json:"amountMin"`
	AmountMax       decimal.Decimal `json:"amountMax"`
	RecommendedFee  decimal.Decimal `json:"recommendedFee"`
}

func IsKnownProductType(value string) bool {
	for _, p := range ProductTypes {
		if p.Value == value {
			return true
		}
	}
	return false
}
