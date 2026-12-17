# Adopsi UI admin OSS (TailAdmin)

## Keputusan spike (Fase 0)

**Base:** [TailAdmin Free](https://github.com/TailAdmin/free-nextjs-admin-dashboard) (MIT, Next 16, React 19, Tailwind v4).

**Tidak di-clone utuh** — hanya pola yang diadopsi:

- Sidebar collapsible (desktop) + drawer `Sheet` (`@base-ui/react/dialog`) di mobile
- `SidebarProvider` + persist `localStorage` (mirip TailAdmin)
- Utilitas `cn` / deps ringan (`clsx`, `tailwind-merge`, `cva`)

**Tetap Qora Book:**

- `AuthGate`, sesi/OTP, API Go (`NEXT_PUBLIC_API_URL`)
- Komponen `Button`, `Field`, `AdminListRow`, `tableClasses`
- Nav & halaman bisnis di `src/app/*`

**Tidak dipakai dari starter:** halaman demo, ApexCharts, Clerk, mock API.

## File shell baru

| File | Peran |
|------|--------|
| `src/components/layout/SidebarProvider.tsx` | State sidebar |
| `src/components/ui/sheet.tsx` | Menu mobile |
| `src/lib/nav.ts` | Definisi menu operator/admin |
| `src/lib/utils.ts` | `cn()` |

## Tema

Token Qora (`--brand-*`, `--surface`) dipetakan ke alias `--primary` (kompatibel pola shadcn/TailAdmin).

## Port halaman

Semua halaman operator/admin memakai `AppPage` (wrapper `PageContainer`) di dalam shell baru. `PageContainer` memakai max-width progresif (`default` / `wide`) dan padding responsif; logo wordmark memakai `object-contain` + `max-w-full` di `BrandLogo`.

Komponen daftar/tabel tetap: `AdminListRow`, `tableClasses`, `TableSection`.

## Nav & istilah (multi-tenant)

- Admin: **Sumber uang**, **Kelola saldo**, **Rekonsiliasi** (ikon terpisah) — lihat `src/lib/nav.ts` dan [docs/GLOSSARY.md](../../docs/GLOSSARY.md).
- Login: field **Kode usaha** (`organizationSlug`). Registrasi: `/daftar` bila `PUBLIC_REGISTRATION_ENABLED=true`.
- Undangan kasir: `/undangan/[token]`.

## Verifikasi

```bash
cd web && npm run build
```

Smoke manual: daftar/masuk (kode usaha) → Catat → undang kasir → isolasi data antar-usaha di API.