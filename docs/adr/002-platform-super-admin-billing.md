# ADR 002: Super admin platform & billing Midtrans

## Status

Diterima (2026).

## Konteks

Multi-tenant (ADR 001) membutuhkan pengelola platform terpisah dari admin usaha, plus monetisasi paket berlangganan.

## Keputusan

1. **Role `super_admin`** — user di organisasi sistem `qora-platform`; login email + kode usaha `qora-platform`.
2. **API platform** — `/api/platform/*` + middleware `RequireSuperAdmin`; admin tenant `/api/admin/*` memakai `RequireTenantUser`.
3. **Pengaturan** — `app_settings` = platform (SMTP default, OpenAI default, Midtrans, registrasi umum); `tenant_settings` = per usaha (SMTP override, asisten, OTP, timezone).
4. **Billing** — katalog `billing_plans`, invoice `billing_invoices`, checkout Snap Midtrans, webhook `/api/billing/midtrans/notification`.
5. **Enforcement** — kuota cabang/user dari paket; operasi tulis tenant diblok setelah `plan_expires_at` + grace hari.

## Non-goals

Impersonate tenant, Midtrans Subscription API recurring, RLS Postgres.