/** Teks bantuan UI (Bahasa Indonesia) — operator konter */

export const productTypeHints: Record<string, string> = {
  pulsa: "Isi pulsa ke nomor pelanggan lewat app PPOB.",
  data: "Paket data — nominal sesuai harga jual ke pelanggan.",
  token_pln: "Token listrik — nominal token yang terjual.",
  bill_payment: "Pembayaran tagihan (PDAM, internet, dll.).",
  ewallet_topup: "Top-up saldo e-wallet pelanggan.",
  accessory: "Barang fisik (kabel, casing, dll.).",
  fuel_retail: "Bensin eceran — nominal penjualan.",
  transfer: "Jasa transfer uang.",
  cash_withdrawal: "Tarik tunai / agen bank.",
  other: "Transaksi lain yang belum ada kategorinya.",
};

export const copy = {
  login: {
    emailPlaceholder: "kasir@konteranda.com",
    passwordPlaceholder: "Minimal 8 karakter",
    emailHint: "Email yang didaftarkan admin cabang.",
    passwordHint: "Hubungi admin jika lupa password.",
  },
  transaction: {
    pageSubtitle: "Catat uang masuk atau keluar — kurang dari 30 detik.",
    balanceSourceHint: "Dari mana uangnya? Mis. Kas laci, Saldo Payzone.",
    directionHint: "Uang masuk = ke konter. Uang keluar = keluar dari sumber ini.",
    productHint: "Pilih jenis layanan yang baru dilayani.",
    amountPlaceholder: "50000",
    amountHint: "Nominal transaksi dalam rupiah (tanpa titik).",
    feeLabel: "Komisi (untung Anda)",
    feePlaceholder: "2000",
    feeHint: "Uang yang Anda terima sebagai untung/komisi. Isi 0 jika tidak ada.",
    externalRefPlaceholder: "TRX123456789",
    externalRefHint: "Nomor transaksi dari aplikasi PPOB (Payzone, dll.) — opsional.",
    notePlaceholder: "Budi — pulsa 50rb",
    noteHint: "Nama pelanggan atau ringkasan singkat — opsional.",
    emptySourcesTitle: "Belum ada sumber saldo",
    emptySourcesBody:
      "Admin perlu menambahkan Kas, saldo PPOB, atau rekening di menu Saldo dulu.",
    errorGeneric: "Gagal memuat data. Pastikan Anda masih masuk dan internet stabil.",
  },
  voucher: {
    pageSubtitle:
      "Voucher kosong + isi kuota di app = Act fisik. Stok sudah terisi = jual langsung.",
    profileHint: "Pilih paket yang sering dijual agar nominal terisi otomatis.",
    blankHint: "Lembar voucher kosong yang dipakai untuk transaksi ini.",
    ppobSourceHint: "Saldo app yang terpotong saat mengisi kuota.",
    ppobAmountPlaceholder: "8000",
    ppobAmountHint: "Nominal yang terpotong di app PPOB saat act/isi kuota.",
    cashHint: "Uang tunai yang Anda terima dari pelanggan.",
    sellPlaceholder: "10000",
    sellHint: "Harga yang dibayar pelanggan.",
    readyHint: "Voucher yang sudah berisi paket, tinggal jual.",
    marginPreview: "Perkiraan untung",
    emptyVariantsTitle: "Belum ada data voucher",
    emptyVariantsBody:
      "Minta admin mengatur varian dan stok di menu Stok voucher.",
  },
  admin: {
    saldoSubtitle: "Atur saldo awal dan penyesuaian per Kas / PPOB / rekening.",
    openingHint: "Saldo saat pertama kali pakai Qora Book di sumber ini.",
    targetHint: "Sesuaikan jika saldo di app tidak sama dengan catatan.",
    notePlaceholder: "Koreksi setelah cek Payzone",
    usersSubtitle: "Tambah kasir atau admin per cabang.",
    settingsSubtitle: "Email OTP dan SMTP untuk pengiriman kode login.",
    laporanSubtitle: "Ringkasan uang masuk/keluar dan untung per hari.",
    stokSubtitle: "Varian voucher, stok, dan profil act untuk kasir.",
    userNamePlaceholder: "Budi Santoso",
    userEmailPlaceholder: "kasir@konteranda.com",
    userHpPlaceholder: "081234567890",
    userPasswordHint: "Minimal 8 karakter — kasir pakai untuk masuk.",
    smtpHostHint: "Mis. smtp.gmail.com atau smtp host penyedia email.",
    smtpHostPlaceholder: "smtp.gmail.com",
    smtpPortHint: "Biasanya 587 (TLS) atau 465 (SSL).",
    smtpUserHint: "Akun login ke server SMTP.",
    smtpFromHint: "Alamat yang tampil sebagai pengirim OTP.",
    smtpTestHint: "Kirim email percobaan untuk memastikan OTP bisa terkirim.",
    laporanFromHint: "Awal rentang laporan (termasuk hari ini).",
    variantNameHint: "Nama yang muncul di layar kasir, mis. Voucher kosong XL.",
    variantCostHint: "HPP / modal per lembar dalam rupiah.",
    profileActHint: "Shortcut di menu Voucher — isi nominal PPOB & jual otomatis.",
  },
} as const;

export function productTypeHint(value: string): string {
  return productTypeHints[value] ?? copy.transaction.productHint;
}