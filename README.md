# Qora Book

Pembukuan konter pulsa — ramah untuk operator yang tidak ahli akuntansi.

## Stack

- **Backend:** Go (`backend/`)
- **Frontend:** Next.js (`web/`)
- **Database:** PostgreSQL (`migrations/`)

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

### Cabang & hapus cabang

- Cabang baru otomatis mendapat sumber saldo default (Kas, PPOB, Bank, Lakupandai).
- Hapus cabang hanya jika tidak ada pengguna (termasuk cabang utama di profil), stok tersisa, atau riwayat penjualan/mutasi.
- Jalankan migrasi hingga versi terbaru (mis. `000006_sessions_branch_fk`) agar sesi login tidak memblokir hapus cabang.

**Reset penuh (hanya dev/staging, bukan production tanpa backup):** drop database, buat lagi, jalankan API dengan `RUN_MIGRATIONS=true`, lalu bootstrap admin lewat endpoint `/api/auth/bootstrap`.

**Binary rilis** (`qora-book-api`): letakkan file `.env` di folder yang sama dengan binary (atau jalankan dari folder yang berisi `.env`). Isi minimal:

```bash
DATABASE_URL=postgres://qorabook:qorabook@localhost:54928/qorabook?sslmode=disable
MIGRATIONS_PATH=./migrations   # wajib ada folder migrations/ di samping binary; bisa dikosongkan untuk deteksi otomatis
RUN_MIGRATIONS=true
SESSION_SECRET=ubah-ini-minimal-32-karakter-random-dev
SETTINGS_ENCRYPTION_KEY=ubah-ini-32-byte-key-untuk-smtp!!!!!!!!
```

Tanpa `DATABASE_URL` di environment / `.env`, API memakai default **port 5432** (Docker).

Alternatif tanpa `.env`: `export DATABASE_URL=...` lalu `./qora-book-api`.

### 3. Web

```bash
cd web
cp ../.env.example .env.local
npm run dev
```

Buka `http://localhost:3000`

### Landing page (marketing)

Aplikasi terpisah di `landing-page/` — deploy ke subdomain root (mis. `qorabook.com`); aplikasi konter di subdomain `app` (`web/`).

```bash
cd landing-page
cp ../.env.example .env.local   # isi NEXT_PUBLIC_API_URL dan NEXT_PUBLIC_APP_URL
npm ci
npm run dev
```

Buka `http://localhost:3001`. Section **Harga** memuat paket aktif dari `GET /api/public/plans`.

Jika landing dan API beda origin, tambahkan origin landing ke `CORS_ALLOWED_ORIGINS` di `.env` backend (lihat `.env.example`).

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

Lalu buka `/login` — masuk dengan **kode usaha** + **email + password**. Opsional: di **Pengaturan** isi SMTP, tes kirim email, lalu **aktifkan 2FA** (kode 6 digit setelah password).

**Usaha baru (multi-tenant):** set `PUBLIC_REGISTRATION_ENABLED=true` di `.env`, jalankan migrasi hingga `000023_organizations`, lalu buka `/daftar` untuk membuat organisasi + cabang pertama.

Admin dapat menambah **kasir** lewat **Undang kasir** di `/admin/users` (tautan `/undangan/…`) atau tetap menambah langsung dengan password di form lama.

Arsitektur tenancy: [docs/adr/001-multi-tenant.md](docs/adr/001-multi-tenant.md), [docs/GLOSSARY.md](docs/GLOSSARY.md). Setelah perubahan besar, indeks ulang knowledge graph: `index_repository` pada root repo (codebase-memory MCP).

### Super admin platform

Migrasi `000024_platform_super_admin`, lalu bootstrap sekali:

```bash
curl -X POST http://localhost:8080/api/platform/bootstrap \
  -H 'Content-Type: application/json' \
  -d '{
    "bootstrapToken": "token-super-admin-sekali",
    "nama": "Super Admin",
    "email": "super@qora.local",
    "password": "GantiPassword8"
  }'
```

Login di `/login` dengan **kode usaha `qora-platform`**. Kelola tenant di `/platform`.

**Midtrans:** isi kunci di Pengaturan platform (`/platform/settings`); set URL notifikasi ke `https://<api>/api/billing/midtrans/notification`. Admin tenant tidak bisa checkout sampai kunci server dan client terisi — halaman Paket & tagihan menampilkan info, bukan error teknis.

**Firebase & GA4:** super admin mengisi di Pengaturan platform — satu project Firebase, dua Web app (aplikasi + landing) masing-masing dengan App ID dan Measurement ID GA4. Browser memuat config publik dari `GET /api/auth/config`. Service account JSON (untuk keperluan server nanti) disimpan terenkripsi; `SETTINGS_ENCRYPTION_KEY` harus diset.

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
Admin: `/api/admin/users`, `/api/admin/settings/smtp`, `/api/admin/settings/security`, `/api/admin/settings/assistant` (AI Asisten OpenAI — kunci terenkripsi, butuh `SETTINGS_ENCRYPTION_KEY`).  
Asisten (kasir/admin): `GET /api/assistant/status`, `POST /api/assistant/chat` — aktif lewat Pengaturan admin.

Setelah mengubah [`web/src/lib/guide.ts`](web/src/lib/guide.ts), perbarui [`backend/internal/assistant/knowledge.md`](backend/internal/assistant/knowledge.md) (lihat `scripts/sync-assistant-knowledge.sh`).

Semua endpoint pembukuan membutuhkan cookie sesi setelah login.

Admin: `/api/admin/balance-sources` (saldo awal & penyesuaian), `/api/admin/reports/*` (laporan — hanya admin).

## Deploy: web (Vercel) + API terpisah

Web memanggil API lewat `NEXT_PUBLIC_API_URL` (di Vercel: `https://api-kasir.priyama.id`).

Di **server API** (`.env`):

```env
CORS_ALLOWED_ORIGINS=https://cora-book.vercel.app
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
```

Tanpa `CORS_ALLOWED_ORIGINS`, browser dari Vercel ditolak (default hanya `localhost:3000`).  
Login pakai cookie lintas domain → wajib `Secure` + `SameSite=None`.

Kalau ada **nginx** di depan API, jangan blokir `OPTIONS`; teruskan ke `qora-book-api`.

## Release

Workflow **Release** hanya jalan saat **push tag** `v…` atau manual di GitHub → Actions → Release → Run workflow. Push biasa ke `master` **tidak** membuat binary.

Setelah CI hijau di commit yang mau dirilis:

```bash
git tag v1.0.1
git push origin v1.0.1
```

Di [Releases](https://github.com/OwnerAR/cora-book/releases) muncul asset `qora-book-api_…` (binary + folder `migrations/`), `qora-book-migrations_….tar.gz` (SQL saja), dan `qora-book-web_….tar.gz`.

**Tag sudah ada tapi tidak ada release?** Cek Actions → workflow **Release** (harus ada run). Tag lama yang dipush sebelum workflow aktif tidak otomatis dijalankan ulang — buat tag baru di commit terbaru, atau hapus tag remote lalu push lagi:

```bash
git push origin :refs/tags/v1.0.0
git tag -f v1.0.0
git push origin v1.0.0
```