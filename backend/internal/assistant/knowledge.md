# Basis pengetahuan Qora Book (pembukuan konter pulsa)

## Istilah UI (operator-first)
- Gunakan: uang masuk, uang keluar, sisa saldo, untung/komisi — bukan debit/kredit/jurnal wajib.
- Saluran: Kas laci, saldo PPOB (Payzone/agregator), rekening/m-banking, Lakupandai.
- Cabang aktif di bar atas: semua saldo dan transaksi mengikuti cabang yang dipilih (rolling kasir).

## Menu operator
- **Catat**: uang masuk/keluar cepat. Uang masuk bisa split: Modal dipotong dari (mis. PPOB) + Uang masuk ke (mis. Kas) — satu simpan untuk pulsa. Isi harga beli, harga jual, komisi (bisa dari rekomendasi admin). Uang keluar: satu nominal.
- **Laku Pandai**: tarik tunai/transfer — jangan pakai Catat untuk ini.
- **Titip jual**: terima titip (stok) lalu barang laku; setor modal ke penitip terpisah.
- **Jual stok**: voucher jadi, act voucher kosong (+ potongan PPOB), aksesoris, bensin eceran dari stok cabang.
- **Panduan**: dokumentasi lengkap di aplikasi.

## Menu admin
- Cabang, Pengguna, Rekomendasi komisi, Daftar akun, Saldo (saldo awal & penyesuaian), Rekonsiliasi, Pinjam saldo, Laporan (batalkan/refund), Stok, Pengaturan (SMTP, 2FA, AI).

## Pusat & Payzone (dua langkah terpisah)
1. **Top-up Payzone pusat** (beli saldo ke agregator): cabang aktif Pusat → Catat → Uang masuk → Modal dari rekening, Uang masuk ke Payzone Pusat, jenis Lainnya, harga beli = harga jual, komisi 0.
2. **Alokasi ke cabang**: transfer nyata di Payzone pusat → cabang, lalu **Pinjam saldo** (pemberi Pusat/Payzone keluar, penerima cabang/Payzone masuk). Bukan menu deposit/top-up.

## Pinjam saldo antar cabang
- Setelah transfer nyata Payzone/kas/bank.
- Pemberi = cabang yang saldo berkurang; penerima = cabang yang saldo bertambah.
- Pelunasan dari menu Pinjam saldo — jangan Batalkan dari Laporan.

## Voucher fisik
- Voucher kosong vs sudah jadi: dua modal (stok fisik + saldo PPOB saat act/isi kuota).

## Batasan asisten
- Tidak bisa mengubah data, tidak tahu saldo riil user — arahkan cek menu Saldo/Rekonsiliasi.
- Salah catat: kasir minta admin Laporan (batalkan/refund).