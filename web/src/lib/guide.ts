export type GuideSection = {
  title: string;
  intro?: string;
  steps?: string[];
  tips?: string[];
};

export const guide = {
  pageTitle: "Panduan Qora Book",
  pageSubtitle:
    "Cara pakai pembukuan konter — bahasa sederhana, tanpa istilah akuntansi rumit.",

  mulaiCepat: {
    title: "Mulai cepat",
    intro:
      "Qora Book mencatat uang masuk, uang keluar, sisa saldo per Kas / PPOB / rekening, dan untung harian per cabang.",
    steps: [
      "Masuk dengan email dan password dari admin.",
      "Di bar atas, pilih cabang aktif jika Anda kerja di lebih dari satu cabang (rolling). Semua saldo dan transaksi yang Anda lihat mengikuti cabang yang dipilih.",
      "Menu kiri: Catat, Laku Pandai, Titip jual, Jual stok, Panduan. Admin punya menu tambahan di bawah.",
    ],
  } satisfies GuideSection,

  panduanKasir: {
    title: "Panduan kasir",
    steps: [
      "Buka menu Catat. Pilih arah: uang masuk (pelanggan bayar) atau uang keluar (modal keluar / potong saldo PPOB).",
      "Pilih sumber dana: Kas laci, Saldo PPOB (Payzone), rekening, atau Lakupandai — sesuai dari mana uangnya.",
      "Pilih jenis transaksi: Pulsa, paket data, token PLN, dll. Ini hanya label agar laporan rapi.",
      "Uang masuk — mode Penjualan (modal + kas): untuk pulsa/PPOB. Pilih Modal dipotong dari (mis. Payzone) dan Uang masuk ke (mis. Kas); satu simpan = dua baris saldo otomatis. Isi harga beli dan harga jual; komisi dari selisih (bisa diubah).",
      "Uang masuk — mode Hanya satu akun: uang benar-benar masuk ke satu Kas/rekening tanpa potong sumber lain di cabang ini (jarang untuk kasir harian). Uang keluar: tetap satu akun, satu nominal.",
      "Laku Pandai: tarik tunai atau transfer — komisi dari agen masuk akun Lakupandai; biaya admin ke pelanggan (jika ada) isi terpisah dan masuk Kas. Jangan pakai menu Catat untuk tarik/transfer.",
      "Titip jual: Terima titip dulu (stok), lalu Barang laku pilih dari daftar stok. Baris dengan stok habis tetap tampil — gunakan Terima lagi untuk tambah lembar, atau Edit (admin) untuk qty/catatan. Hapus (admin) hanya jika stok 0 dan tidak ada hutang modal terbuka. Uang laku masuk kas; setor modal ke penitip terpisah.",
      "Setelah simpan, sisa saldo per sumber terupdate. Riwayat transaksi tampil di bawah form.",
      "Menu Jual stok: jual voucher sudah jadi (stok fisik), act voucher fisik (kosong + isi kuota lewat PPOB), aksesoris, atau bensin eceran dari stok (jika admin sudah atur varian). Pastikan cabang aktif sudah benar sebelum jual.",
      "Bensin eceran tanpa stok di menu Stok: beli stok — Catat uang keluar dari Kas (jenis Lainnya, catatan jelas); jual — Catat uang masuk Kas jenis Bensin eceran. Saldo Payzone untuk pulsa/PPOB, bukan untuk beli bensin fisik.",
      "Salah catat atau refund uang ke pelanggan? Kasir tidak bisa membatalkan dari sini — minta admin buka menu Laporan (batalkan transaksi atau refund).",
      "Profil: klik avatar kanan atas → Info akun untuk ubah email/password. Keluar dari menu yang sama.",
    ],
    tips: [
      "Ganti cabang di bar atas sebelum mulai shift di lokasi lain.",
      "Jika daftar jenis transaksi kosong, refresh halaman atau hubungi admin (biasanya masalah koneksi ke server).",
      "Uang keluar ditolak jika saldo akun tidak cukup — cek sisa saldo di dashboard atau minta admin sesuaikan setelah rekonsiliasi Payzone/kas.",
    ],
  } satisfies GuideSection,

  panduanAdmin: {
    title: "Panduan admin — urutan setup",
    intro:
      "Lakukan sekali saat pertama pakai, lalu rutin cek saldo dan laporan per cabang.",
    steps: [
      "Cabang: tambah nama cabang konter. Cabang baru otomatis dapat sumber saldo default (Kas, PPOB, Bank, Lakupandai).",
      "Pengguna: buat akun kasir/admin (password dikirim otomatis ke email — SMTP wajib di Pengaturan). Centang semua cabang tempat kasir boleh kerja (rolling). Kasir hanya bisa pilih cabang yang ditugaskan; admin bisa pilih semua cabang.",
      "Rekomendasi komisi: atur rentang nominal per jenis transaksi (mis. pulsa Rp 1.000–50.000 → komisi Rp 2.000). Aturan global untuk semua cabang; kasir melihat saran di menu Catat tetapi tetap bisa ubah angka komisi.",
      "Daftar akun: tambah rekening atau saldo PPOB sendiri per cabang aktif (di luar 4 akun default). Atur saldo awal tetap di menu Saldo.",
      "Saldo: untuk tiap cabang, pilih cabang aktif di bar atas lalu atur saldo awal tiap sumber (Payzone, kas, dll). Koreksi dengan penyesuaian jika saldo di app tidak sama dengan catatan.",
      "Rekonsiliasi: pilih tanggal snapshot, lihat ringkasan semua cabang (akun minus & selisih). Isi saldo riil per akun dari Payzone/kas fisik, Simpan snapshot, lalu Sesuaikan jika catatan Qora sudah benar tetapi beda dengan riil. Jalankan migrasi 000015 di deploy.",
      "Stok: tambah varian (voucher kosong/jadi, aksesoris, bensin eceran). Terima stok per cabang (bukan set jumlah absolut). Bensin: isi total bayar + Kas laci agar stok naik dan uang keluar tercatat. Profil act untuk kasir di menu Jual stok.",
      "Laporan: pilih rentang tanggal; data mengikuti cabang aktif di bar atas. Cocokkan dengan omzet harian konter. Di daftar transaksi, admin bisa Batalkan atau Refund baris yang masih aktif.",
      "Batalkan transaksi (di Laporan): untuk salah catat — baris jadi Dibatalkan (tidak masuk saldo lagi), tanpa entri pembalik terpisah. Stok voucher/titip dikembalikan jika ada; grup split PPOB+kas ikut sekaligus. Wajib isi alasan.",
      "Refund (di Laporan): transaksi benar tetapi uang dikembalikan ke pelanggan. Hanya dari baris uang masuk; mencatat uang keluar dari akun yang dipilih. Stok tidak naik otomatis. Refund parsial boleh selama tidak melebihi nominal masuk.",
      "Pinjam saldo antar cabang: untuk alokasi saldo yang sudah ada di Payzone pusat ke cabang — lihat juga bagian Pusat & Payzone di bawah. Pelunasan lewat menu Pinjam saldo; jangan Batalkan dari Laporan.",
      "Pengaturan: email OTP dan SMTP jika ingin kode verifikasi saat login.",
    ],
    tips: [
      "Jangan hapus cabang yang masih punya pengguna, stok, atau riwayat penjualan. Cabang kosong bisa dihapus setelah migrasi terbaru; buat cabang baru untuk mendapat sumber saldo otomatis.",
      "Pelatih kasir: arahkan baca bagian Panduan kasir di halaman ini.",
      "Dari Laporan tidak bisa batalkan: penyesuaian saldo, saldo awal, pinjaman antar cabang, atau entri koreksi yang sudah dibuat. Titip jual yang sudah dilunasi ke supplier juga tidak bisa dibatalkan dari sini.",
      "Refund membutuhkan saldo cukup di akun yang dipilih. Batalkan tidak membuat uang keluar baru.",
      "Saldo masih selisih setelah batalkan? Cek duplikat catat di Laporan (grup split), pakai menu Rekonsiliasi atau skrip scripts/audit-transactions.sql, lalu penyesuaian jika perlu.",
    ],
  } satisfies GuideSection,

  pusatPayzone: {
    title: "Pusat & Payzone — deposit dan alokasi ke cabang",
    intro:
      "Kalau pusat punya akun Payzone sendiri lalu mengirim saldo ke akun Payzone tiap cabang: catat dua langkah terpisah di Qora Book. Jangan gabung deposit ke agregator dengan kirim ke cabang dalam satu entri.",
    steps: [
      "Top-up / beli saldo Payzone untuk akun pusat: cabang aktif Pusat → Catat → Uang masuk → mode Penjualan (modal + kas). Modal dari rekening pembayaran deposit; uang masuk ke Payzone Pusat. Jenis: Lainnya; harga beli = harga jual (komisi 0).",
      "Terima setoran tunggal (cash/rekening masuk tanpa potong akun lain di cabang yang sama): Catat → Uang masuk → mode Hanya satu akun → pilih akun tujuan dan nominal. Bukan untuk uang yang sebenarnya pindah antar cabang — itu lewat Pinjam saldo setelah transfer nyata.",
      "Alternatif top-up: Catat uang keluar dari rekening (Lainnya), lalu menu Saldo → Sesuaikan akun Payzone Pusat ke angka di app Payzone. Kurang rapi di laporan harian; pakai split Catat jika bisa.",
      "Kirim saldo ke cabang (transfer internal Payzone): lakukan dulu di app Payzone dari akun pusat ke akun cabang. Lalu menu Pinjam saldo — cabang pemberi: Pusat (akun Payzone pusat); penerima: cabang tujuan (akun Payzone cabang). Nominal = yang benar-benar masuk di Payzone cabang. Bukan catatan beli saldo ke agregator.",
      "Pelunasan: jika cabang mengembalikan saldo ke pusat lewat Payzone, gunakan Pelunasan di menu Pinjam saldo (bukan Batalkan di Laporan).",
    ],
    tips: [
      "Deposit pusat ke Payzone hanya menambah saldo Payzone pusat. Alokasi ke cabang selalu lewat Pinjam saldo setelah transfer nyata di Payzone.",
      "Laporan cabang Pusat: top-up tampil sebagai transaksi biasa; pinjaman ke cabang sebagai pinjaman antar cabang.",
    ],
  } satisfies GuideSection,
};