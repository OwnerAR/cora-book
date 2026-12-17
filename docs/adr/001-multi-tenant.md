# ADR 001: Multi-tenant per usaha konter

## Status

Diterima (2026).

## Konteks

Qora Book awalnya untuk satu instalasi (semua cabang dalam satu database global). Produk akan dibuka untuk banyak usaha konter (SaaS) dengan registrasi umum.

## Keputusan

1. **Tenant** = baris `organizations` (nama usaha, `slug` unik).
2. **Cabang** = `branches.organization_id`; nama cabang unik per organisasi.
3. **Pengguna** = `users.organization_id`; email unik per organisasi (`LOWER(email)` + `organization_id`).
4. **Login** = email + **kode usaha** (`slug`), bukan email global.
5. **Admin** = admin **dalam organisasi** (bukan platform); hanya melihat cabang & pengguna organisasinya.
6. **Isolasi** = filter `organization_id` di aplikasi (bukan RLS Postgres v1).
7. **Registrasi umum** = buat organisasi + cabang pertama + user admin; staff hanya lewat undangan.
8. **Pengaturan tenant** = `tenant_settings`; SMTP/OTP global tetap bisa di `app_settings` / env.

## Konsekuensi

- Semua query admin yang menyentuh `branches`, `users`, `product_variants`, `fee_recommendations` wajib scope organisasi.
- Data lama: satu organisasi `default` + backfill migrasi `000023`.
- Bootstrap env tetap untuk instalasi kosong; setelah ada user, bootstrap ditutup.

## Non-goals v1

Billing, subdomain per tenant, self-join ke organisasi lain, merge tenant.