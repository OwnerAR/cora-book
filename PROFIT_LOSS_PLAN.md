# Rencana Implementasi: Laporan Laba Rugi (Profit & Loss) Nyata

## Ringkasan

Saat ini laporan (`/admin/laporan`) hanya menampilkan uang masuk/keluar dan `TotalFee` (komisi) per transaksi. `TotalFee` bukan laba riil karena tidak mengurangi HPP (harga pokok penjualan) dari stok terjual. Kodebase sudah memiliki infrastruktur FIFO (`stock_batches`, `ConsumeStockFIFOTx`, `inventory_fifo.go`) yang mencatat HPP saat jual stok/voucher, tetapi nilai HPP tersebut tidak dihitung ulang ke laporan.

Rencana ini menambahkan endpoint & struktur laporan Laba Rugi nyata: Pendapatan, HPP (COGS, berbasis FIFO batch), Laba Kotor, Biaya Operasional, dan Laba Bersih, dengan breakdown per cabang dan per hari.

## Data yang Tersedia (tanpa migrasi baru)

- `transactions` (amount, fee, direction, product_type, branch_id, status, created_at). `fee` pada transaksi `in` berisi margin/komisi.
- `stock_batches` (variant_id, branch_id, qty_remaining, unit_cost, received_at) — FIFO HPP.
- `voucher_sales` (ready_cost, total_cost, sell_amount, margin, qty, kind).
- `stock_movements`, `product_variants`, `consignment_payables`.

Tidak diperlukan migrasi baru; skema sudah mendukung. Yang perlu ditambah adalah query agregasi + endpoint + UI.

## Struktur Baru di Model

Tambahkan di `backend/internal/model/model.go`:

```go
type ProfitLossReport struct {
    BranchID        string          `json:"branchId,omitempty"`
    BranchName      string          `json:"branchName,omitempty"`
    PeriodStart     string          `json:"periodStart"`
    PeriodEnd       string          `json:"periodEnd"`
    Revenue         decimal.Decimal `json:"revenue"`          // total penjualan (in, non-adjustment)
    COGS            decimal.Decimal `json:"cogs"`             // HPP FIFO dari penjualan stok/voucher
    GrossProfit     decimal.Decimal `json:"grossProfit"`      // Revenue - COGS
    OperatingExpense decimal.Decimal `json:"operatingExpense"` // outflows non-stok (biaya, beli stok? lihat catatan)
    NetProfit       decimal.Decimal `json:"netProfit"`         // GrossProfit - OperatingExpense
    ByProduct       []ProfitLossByProduct `json:"byProduct,omitempty"`
    ByDay           []ProfitLossDay       `json:"byDay,omitempty"`
    ByBranch        []ProfitLossBranch    `json:"byBranch,omitempty"`
}

type ProfitLossByProduct struct {
    ProductType string          `json:"productType"`
    Revenue     decimal.Decimal `json:"revenue"`
    COGS        decimal.Decimal `json:"cogs"`
    GrossProfit decimal.Decimal `json:"grossProfit"`
    Count       int             `json:"count"`
}

type ProfitLossDay struct {
    Date        string          `json:"date"`
    Revenue     decimal.Decimal `json:"revenue"`
    COGS        decimal.Decimal `json:"cogs"`
    GrossProfit decimal.Decimal `json:"grossProfit"`
}

type ProfitLossBranch struct {
    BranchID    string          `json:"branchId"`
    BranchName  string          `json:"branchName"`
    Revenue     decimal.Decimal `json:"revenue"`
    COGS        decimal.Decimal `json:"cogs"`
    GrossProfit decimal.Decimal `json:"grossProfit"`
    NetProfit   decimal.Decimal `json:"netProfit"`
}
```

Frontend `web/src/lib/types.ts` tambahkan tipe padanannya (string untuk decimal).

## Backend

### 1. Repository interface & implementasi

Tambahkan ke `Repository` interface di `service.go`:

```go
ProfitLossReport(ctx context.Context, branchID string, from, to time.Time) (model.ProfitLossReport, error)
ProfitLossReportByOrg(ctx context.Context, organizationID string, from, to time.Time) (model.ProfitLossReport, error)
```

Implementasi di `backend/internal/repository/report_profit_loss.go` (file baru).

Logika:

**Pendapatan (Revenue):**
```sql
SELECT COALESCE(SUM(amount),0)
FROM transactions
WHERE branch_id=$1 AND status='active' AND direction='in'
  AND product_type NOT IN ('penyesuaian_saldo','saldo_awal','koreksi_batal','koreksi_refund')
  AND created_at >= $2 AND created_at < $3
```
Per product_type group by untuk `ByProduct`.

**HPP (COGS):**
- Untuk penjualan stok (voucher_ready, accessory, fuel_retail): HPP sudah tersimpan di `voucher_sales.ready_cost` (FIFO consumed). Join `transactions` (in, product_type in voucher_ready_sale/accessory/fuel_retail) ke `voucher_sales` via `sale_group_id`. Sum ready_cost.
- Untuk act_voucher_fisik: HPP = `blank_cost + ppob_amount` (= total_cost) dari voucher_sales.
- Untuk pulsa/data/token/dll (PPOB): HPP = amount yang keluar dari sumber PPOB pada sale group (transaction out dengan product_type yang sama & sale_group_id sama). Atau gunakan `transactions` out yang terkait.
- Untuk consignment: HPP = `modal_amount` dari consignment_payables yang sudah terjual (status settled? atau semua payable created in range).

Pendekatan paling sederhana dan konsisten: hitung COGS dari `voucher_sales` (ready_cost/total_cost) untuk penjualan stok, ditambah `consignment_payables.modal_amount` untuk titip jual, ditambah transaksi `out` PPOB yang terkait sale group (amount) untuk layanan PPOB. Untuk transaksi `out` yang merupakan beli stok (`fuel_purchase`) TIDAK dihitung sebagai COGS periode ini (akan jadi HPP saat terjual).

**Biaya Operasional (Operating Expense):**
Transaksi `out` yang bukan HPP dan bukan beli stok: mis. biaya operasional dicatat manual. Untuk awal, definisikan OperatingExpense = SUM(amount) transaksi `out` dengan product_type in ('other'?) — ini bisa disesuaikan. Saran: buat product_type 'operating_expense' atau gunakan transaksi out yang bukan fuel_purchase dan bukan outflow PPOB yang terkait penjualan. Untuk v1, hitung sebagai total outflow non-penjualan-stok (fuel_purchase dikecualikan karena kapitalisasi stok). NetProfit = GrossProfit - OperatingExpense.

**ByDay:** group by date (timezone) revenue & cogs.

**ByBranch (org-level):** group by branch.

### 2. Service layer

Di `backend/internal/service/` tambahkan `admin_service` method atau di `Service`: `ProfitLossReport(ctx, from, to)` (branch dari context) dan `ProfitLossReportByOrg(ctx, orgID, from, to)` (super admin). Untuk v1 cukup branch-level + org-level agregasi.

### 3. Handler

Di `admin_handler.go`:
- Mount `r.Get("/reports/profit-loss", h.profitLossReport)`
- Handler `profitLossReport` parse range via `parseReportRange`, optional `branchId` query (default cabang user / semua cabang org untuk admin). Panggil service, tulis JSON.

### 4. Frontend

- `web/src/lib/types.ts`: tambah `ProfitLossReport`, `ProfitLossByProduct`, `ProfitLossDay`, `ProfitLossBranch`.
- `web/src/lib/api.ts`: `getAdminProfitLossReport(from, to, branchId?)`.
- `web/src/app/admin/laporan/page.tsx` atau halaman baru `/admin/laporan/laba-rugi`: tambah section "Laba Rugi" dengan kartu: Pendapatan, HPP, Laba Kotor, Biaya Operasional, Laba Bersih; tabel per hari dan per produk.

## Urutan Implementasi

1. Tambah struct model (backend + frontend types).
2. Buat repository `report_profit_loss.go` + tests.
3. Tambah method ke Repository interface & Service.
4. Tambah handler + route.
5. Tambah api.ts function.
6. Update laporan page / buat halaman baru.
7. Build & test.

## Catatan & Risiko

- HPP FIFO hanya akurat untuk penjualan stok yang melewati `ConsumeStockFIFOTx`. Penjualan PPOB (pulsa/data) tidak memiliki HPP tercatat kecuali outflow PPOB terkait sale group; perlu join ke transactions out dengan sale_group_id yang sama.
- Biaya operasional belum memiliki product_type khusus; v1 gunakan definisi "outflow non-penjualan-stok" dan dokumentasikan. Saran migrasi v2: tambah product_type `operating_expense` atau tabel expenses.
- Void/refund: transaksi voided harus dikecualikan (status='active'). Refund membuat transaksi koreksi; pastikan tidak double count.
- Timezone: gunakan reportTimezone org untuk grouping per hari.
- Nilai decimal: gunakan shopspring/decimal, jangan float.

## Migrasi (opsional, v2)

Tidak wajib untuk v1. Jika ingin tracking biaya operasional terpisah, buat migrasi `000026_expenses.up.sql`:
```sql
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    category TEXT NOT NULL,
    amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by_user_id UUID REFERENCES users(id)
);
```
Dan integrasi ke COGS/OperatingExpense.
