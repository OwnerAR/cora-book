# Adopsi UI TailAdmin (Qora Book web)

## Sumber

[TailAdmin Free Next.js](https://github.com/TailAdmin/free-nextjs-admin-dashboard) v2.5.x (MIT) — di-vendor ke `web/src/` via [web/scripts/vendor-tailadmin.sh](../scripts/vendor-tailadmin.sh). Lisensi: [web/vendor/tailadmin/LICENSE](../vendor/tailadmin/LICENSE).

## Shell produk

- **Layout:** `QoraAdminLayout` + sidebar/header TailAdmin (`layout/app-layout`, `components/ui/sidebar`)
- **Menu:** [qora-data.tsx](../src/layout/app-layout/sidebar/qora-data.tsx) dari [nav.ts](../src/lib/nav.ts)
- **Auth:** `AuthGate` / `PlatformGate` memakai shell baru (bukan `AppSidebar` / `AppTopBar` lama)
- **Login/daftar:** route group `(auth)/` dengan layout grid TailAdmin
- **Tema:** `globals.css` TailAdmin + alias token Qora (`--brand-*`, `bg-surface`, dll.)

## Demo template (disembunyikan)

- Prefix: `/tailadmin-demo/*` (charts, forms, tables, UI elements, …)
- Menu **UI Kit (demo)** hanya jika `NEXT_PUBLIC_SHOW_TAILADMIN_DEMOS=true` **atau** user `super_admin`
- Tanpa env: halaman demo mengembalikan 404 (kecuali super_admin)

## Konvensi file bentrok

| Qora (bisnis) | TailAdmin |
|---------------|-----------|
| `qora-field.tsx`, `qora-alert.tsx`, `Button.tsx` | `field.tsx`, `alert.tsx`, `ta-button.tsx` |

## Halaman produk Qora (layout mirip demo Pro, komponen Free)

Demo TailAdmin Pro untuk **transactions**, **products-list**, **Add product**, dan **billing** tidak di-vendor (lisensi Pro). Halaman berikut meniru pola visual memakai komponen MIT yang sudah ada (`table-three`, `table-five`, `Card`, `Table`, `components/main/profile/*`):

| Route | Komponen Qora |
|-------|----------------|
| `/transaksi` | `QoraTransactionsShell`, toolbar search, pagination `table-three` |
| `/admin/stok-voucher/varian` | Tabel gaya `table-five` |
| `/admin/stok-voucher/varian/tambah` | `ComponentCard` + form |
| `/profil` | `QoraProfilePersonalCard`, `QoraProfileSecurityCard` |
| `/admin/billing` | Kartu paket + progress + tabel invoice (dirakit, tanpa source billing Pro) |

## Tetap Qora Book

API Go, auth multi-tenant, copy Indonesia, domain pembukuan — lihat [GLOSSARY.md](../../docs/GLOSSARY.md).

## Verifikasi

```bash
cd web && npm run build
```