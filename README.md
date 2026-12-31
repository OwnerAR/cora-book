# Qora Book

Pembukuan konter pulsa — ramah untuk operator yang tidak ahli akuntansi.

## Fitur utama

- **Transaksi & pembukuan** — catat masuk/keluar uang, penawaran stok (voucher, fuel, aksesoris), titip jual, konsinyasi, dan pinjam saldo.
- **Menu Laku Pandai** — tarik tunai dari kas laci ke akun penampung pilihan kasir, dengan komisi ke akun komisi terpisah dan biaya admin outlet.
- **Laba Rugi real** — laporan keuangan per periode dan per cabang: pendapatan, HPP (FIFO), laba kotor, biaya operasional, dan laba bersih.
- **Rekonsiliasi** — mencocokkan kas, saldo PPOB/PBN, dan stok dengan nominal yang disebut kasir/kawan.
- **Multi-tenant** — banyak usaha/organisasi dan cabang dalam satu aplikasi, dengan pemisahan data per tenant.
- **Pengelolaan pengguna** — undang kasir, login OTP + 2FA, dan peran admin/operator/super admin.
- **Asisten AI** — bantu transaksi dan menjawab pertanyaan kasir (opsional, lewat Pengaturan).

## Stack

- **Backend:** Go (`backend/`) + PostgreSQL (`migrations/`)
- **Frontend:** Next.js (`web/`)
- **Landing page:** Next.js (`landing-page/`) — marketing

## Mulai cepat

### 1. Database

**Docker** (port 5432):

```bash
docker compose up -d
```

**PostgreSQL sudah terpasang di mesin** (mis. port **54928**):

```bash
chmod +x scripts/create-local-db.sh
./scripts/create-local-db.sh
```

Salin `DATABASE_URL` yang ditampilkan ke `.env` (lihat `.env.example`).

### 2. API

```bash
cd backend
cp ../.env.example ../.env   # sesuaikan bila perlu
export DATABASE_URL=postgres://qorabook:qorabook@localhost:5432/qorabook?sslmode=disable
export MIGRATIONS_PATH=../migrations
go run ./cmd/server
```

Server: `http://localhost:8080` — `GET /health`

### 3. Web

```bash
cd web
cp ../.env.example .env.local
npm ci
npm run dev
```

Buka `http://localhost:3000`

### 4. Admin pertama & login

Saat belum ada pengguna di database, buat admin sekali lewat bootstrap:

```bash
curl -X POST http://localhost:8080/api/auth/bootstrap \
  -H 'Content-Type: application/json' \
  -d '{
    "bootstrapToken": "token-rahasia-sekali-pakai",
    "nama": "Administrator",
    "email": "admin@konter.local",
    "password": "GantiPassword8"
  }'
```

(Nilai token/email/password sesuaikan dengan `BOOTSTRAP_*` di `.env`.)

Buka `/login` — masuk dengan **kode usaha** + **email + password**. Opsional: di **Pengaturan** isi SMTP, tes kirim email, lalu **aktifkan 2FA** (kode 6 digit setelah password).

**Usaha baru (multi-tenant):** set `PUBLIC_REGISTRATION_ENABLED=true` di `.env`, jalankan migrasi hingga `000023_organizations`, lalu buka `/daftar` untuk membuat organisasi + cabang pertama.

Admin dapat menambah **kasir** lewat **Undang kasir** di `/admin/users` (tautan `/undangan/…`).

Arsitektur tenancy: [docs/adr/001-multi-tenant.md](docs/adr/001-multi-tenant.md), [docs/GLOSSARY.md](docs/GLOSSARY.md).

## Menjalankan Frontend & Landing Page

- **Web:** `cd web && npm run dev` (port 3000)
- **Landing page:** `cd landing-page && npm run dev` (port 3001). Landing memuat paket harga dari `GET /api/public/plans`.
- Jika landing dan API beda origin, tambahkan origin landing ke `CORS_ALLOWED_ORIGINS` di `.env` backend.

## API utama

| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/api/balance-sources` | Daftar sumber saldo |
| GET | `/api/balances` | Sisa saldo per sumber |
| GET | `/api/transactions` | Transaksi terakhir |
| POST | `/api/transactions` | Catat transaksi |
| GET | `/api/admin/reports/profit-loss?from&to` | Laba Rugi (per periode/cabang) |
| GET | `/api/reports/daily` | Ringkasan harian |
| GET | `/api/meta/product-types` | Jenis produk |

Endpoint auth (publik): `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/me`.  
Admin: `/api/admin/users`, `/api/admin/settings/smtp`, `/api/admin/settings/security`, `/api/admin/settings/assistant`.  
Asisten (kasir/admin): `GET /api/assistant/status`, `POST /api/assistant/chat`.

Setelah mengubah [`web/src/lib/guide.ts`](web/src/lib/guide.ts), perbarui [`backend/internal/assistant/knowledge.md`](backend/internal/assistant/knowledge.md) (lihat `scripts/sync-assistant-knowledge.sh`).

Semua endpoint pembukuan membutuhkan cookie sesi setelah login.

## Deploy (web terpisah dari API)

Web memanggil API lewat `NEXT_PUBLIC_API_URL`. Di server API (`.env`):

```env
CORS_ALLOWED_ORIGINS=https://<domain-web>
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
```

Tanpa `CORS_ALLOWED_ORIGINS`, browser dari Vercel ditolak. Login pakai cookie lintas domain → wajib `Secure` + `SameSite=None`. Kalau ada nginx di depan API, jangan blokir `OPTIONS`; teruskan ke `qora-book-api`.

## Release

Workflow **Release** hanya jalan saat **push tag** `v…` atau manual di GitHub → Actions → Release → Run workflow. Push biasa ke `master` **tidak** membuat binary.

Setelah CI hijau di commit yang mau dirilis:

```bash
git tag v1.0.1
git push origin v1.0.1
```

Di [Releases](https://github.com/OwnerAR/cora-book/releases) muncul asset `qora-book-api_…`, `qora-book-migrations_….tar.gz`, dan `qora-book-web_….tar.gz`.