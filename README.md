# Qora Book

Pembukuan konter pulsa — ramah untuk operator yang tidak ahli akuntansi.

## Stack

- **Backend:** Go (`backend/`)
- **Frontend:** Next.js (`web/`)
- **Database:** PostgreSQL (`migrations/`)

## Mulai cepat

### 1. Database

```bash
docker compose up -d
```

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

Lalu buka `/login` — masuk dengan **email + password**. Opsional: di **Pengaturan** isi SMTP, tes kirim email, lalu **aktifkan 2FA** (kode 6 digit setelah password).

Admin dapat menambah **kasir/operator** di `/admin/users` (nama, email, HP, password, role, cabang).

## API utama

| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/api/balance-sources` | Daftar sumber saldo |
| GET | `/api/balances` | Sisa saldo per sumber |
| GET | `/api/transactions` | Transaksi terakhir |
| POST | `/api/transactions` | Catat transaksi |
| GET | `/api/reports/daily` | Ringkasan harian |
| GET | `/api/meta/product-types` | Jenis produk |

Endpoint auth (publik): `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/me`.  
Admin: `/api/admin/users`, `/api/admin/settings/smtp`, `/api/admin/settings/security`.

Semua endpoint pembukuan membutuhkan cookie sesi setelah login.

Admin: `/api/admin/balance-sources` (saldo awal & penyesuaian), `/api/admin/reports/*` (laporan — hanya admin).

## Release

Setelah CI hijau:

```bash
git tag v0.1.0
git push origin v0.1.0
```

GitHub Actions membuat release dengan binary Go dan arsip Next.js standalone.