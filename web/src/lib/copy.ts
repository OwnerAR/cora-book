/** Teks bantuan UI (Bahasa Indonesia) — operator konter */

export const productTypeHints: Record<string, string> = {
  pulsa: "Isi pulsa ke nomor pelanggan lewat app PPOB.",
  data: "Paket data — nominal sesuai harga jual ke pelanggan.",
  token_pln: "Token listrik — nominal token yang terjual.",
  bill_payment: "Pembayaran tagihan (PDAM, internet, dll.).",
  ewallet_topup: "Top-up saldo e-wallet pelanggan.",
  accessory: "Barang fisik (kabel, casing, dll.).",
  fuel_retail: "Penjualan bensin eceran ke pelanggan — uang masuk kas.",
  fuel_purchase: "Beli stok bensin fisik — uang keluar dari kas laci (bukan Payzone).",
  transfer: "Jasa transfer uang.",
  cash_withdrawal: "Tarik tunai / agen bank.",
  consignment:
    "Barang titip — uang laku masuk kas di Titip jual; setor modal ke penitip terpisah.",
  other: "Transaksi lain yang belum ada kategorinya.",
  koreksi_batal: "Pembalik pembatalan transaksi (admin).",
  koreksi_refund: "Uang keluar refund ke pelanggan (admin).",
};

export const copy = {
  consignmentOutOfStock: "Stok habis",
  footerLine: "© 2026 ETAN — Qora Book untuk konter Anda",
  login: {
    orgSlugLabel: "Kode usaha",
    orgSlugPlaceholder: "toko-budi",
    orgSlugHint:
      "Dari admin usaha atau email undangan. Usaha baru? Lihat kode di halaman daftar setelah mendaftar.",
    emailPlaceholder: "kasir@konteranda.com",
    passwordPlaceholder: "Minimal 8 karakter",
    emailHint: "Email login Anda di usaha ini.",
    passwordHint: "Hubungi admin usaha jika lupa password.",
    registerLink: "Daftar usaha baru",
    inviteHint: "Kasir dengan undangan? Pakai kode usaha dari email undangan.",
    platformHint: "Pengelola platform: kode usaha qora-platform + email super admin.",
  },
  register: {
    title: "Daftar usaha baru",
    subtitle: "Buat akun pemilik dan cabang pertama — gratis untuk mulai.",
    businessNameLabel: "Nama usaha / konter",
    branchNameLabel: "Nama cabang pertama",
    branchNameHint: "Opsional — default: Pusat",
    ownerNameLabel: "Nama Anda",
    passwordHint: "Minimal 8 karakter",
    submitLabel: "Buat akun & masuk",
    loginLink: "Sudah punya akun? Masuk",
    slugReveal:
      "Setelah daftar, kode usaha Anda untuk login ada di profil (atas) — bagikan ke kasir saat mengundang.",
  },
  transaction: {
    pageSubtitle: "Catat uang masuk atau keluar — kurang dari 30 detik.",
    balanceSourceHint: "Dari mana uangnya? Mis. Kas laci, Saldo Payzone.",
    modalSourceLabel: "Modal dipotong dari",
    modalSourceHint: "Sumber yang terpotong, mis. Saldo PPOB saat isi pulsa.",
    inflowSourceLabel: "Uang masuk ke",
    inflowSourceHint: "Tempat uang pelanggan masuk, biasanya Kas laci.",
    catatInModeLabel: "Cara catat uang masuk",
    catatInModeHint:
      "Penjualan pulsa/PPOB: potong modal + uang masuk kas (satu simpan). Hanya satu akun: setoran atau masuk tanpa potong sumber lain.",
    catatInModeSale: "Penjualan (modal + kas)",
    catatInModeSimple: "Hanya satu akun",
    simpleInAmountLabel: "Nominal masuk (Rp)",
    simpleInAmountHint: "Total uang yang masuk ke akun di atas (tanpa pisah harga beli/jual).",
    directionHint: "Uang masuk = ke konter. Uang keluar = keluar dari sumber ini.",
    productHint: "Pilih jenis layanan yang baru dilayani.",
    amountPlaceholder: "50000",
    amountHint: "Nominal transaksi dalam rupiah (tanpa titik).",
    buyPriceLabel: "Harga beli (Rp)",
    buyPriceHint: "Modal atau nominal yang terpotong dari PPOB/kas Anda.",
    buyPricePlaceholder: "48000",
    sellPriceLabel: "Harga jual (Rp)",
    sellPriceHint: "Yang dibayar pelanggan — masuk ke arus kas transaksi ini.",
    sellPricePlaceholder: "50000",
    feeLabel: "Komisi (untung Anda)",
    feePlaceholder: "2000",
    feeHint: "Uang yang Anda terima sebagai untung/komisi. Isi 0 jika tidak ada.",
    feeRecommendBanner: "Rekomendasi admin:",
    feeRecommendUse: "Pakai rekomendasi",
    externalRefPlaceholder: "TRX123456789",
    externalRefHint: "Nomor transaksi dari aplikasi PPOB (Payzone, dll.) — opsional.",
    notePlaceholder: "Budi — pulsa 50rb",
    noteHint: "Nama pelanggan atau ringkasan singkat — opsional.",
    emptySourcesTitle: "Belum ada sumber saldo",
    emptySourcesBody:
      "Admin perlu menambahkan Kas, saldo PPOB, atau rekening di menu Saldo dulu.",
    errorGeneric: "Gagal memuat data. Pastikan Anda masih masuk dan internet stabil.",
  },
  transactionsPage: {
    pageTitle: "Daftar transaksi",
    pageSubtitle:
      "Lihat seluruh riwayat transaksi cabang aktif",
    limitLabel: "Batas per halaman",
    customLimitLabel: "Batas kustom (1–200)",
    resetFilter: "Semua tanggal",
    requestVoidTitle: "Ajukan batalkan transaksi",
    requestVoidHint:
      "Permintaan pembatalan akan dikirim sebagai notifikasi ke admin untuk ditinjau.",
    requestVoidButton: "Request batalkan",
    requestRefundTitle: "Ajukan refund ke admin",
    requestRefundHint:
      "Permintaan refund akan dikirim sebagai notifikasi ke admin. Wajib sertakan alasan.",
    requestRefundButton: "Request refund",
    requestReasonHint: "Jelaskan alasan permintaan ini untuk ditinjau admin.",
    requestRefundAmountHint: "Nominal refund yang diajukan (maksimal nominal masuk).",
    requestSentVoid: "Permintaan pembatalan terkirim ke admin.",
    requestSentRefund: "Permintaan refund terkirim ke admin.",
  },
  lakupandai: {
    agentCommissionHint:
      "Komisi dari jaringan agen — masuk saldo akun Lakupandai (bukan tunai pelanggan).",
    adminFeeHint:
      "Biaya tambahan yang dibebankan ke pelanggan — masuk Kas laci, terpisah dari komisi agen.",
    adminCashHint: "Pilih Kas laci tempat pelanggan membayar biaya admin.",
    marginPreview: "Perkiraan untung konter",
    marginHint: "Komisi agen + biaya admin pelanggan.",
  },
  jualStok: {
    pageTitle: "Jual stok",
    pageSubtitle:
      "Voucher kuota, aksesoris, dan bensin eceran — dari stok cabang aktif.",
    profileHint: "Pilih paket yang sering dijual agar nominal terisi otomatis.",
    blankHint: "Lembar voucher kosong yang dipakai untuk transaksi ini.",
    ppobSourceHint: "Saldo app yang terpotong saat mengisi kuota.",
    ppobAmountPlaceholder: "8000",
    ppobAmountHint: "Nominal yang terpotong di app PPOB saat act/isi kuota.",
    cashHint: "Uang tunai yang Anda terima dari pelanggan.",
    sellPlaceholder: "10000",
    sellHint: "Harga yang dibayar pelanggan.",
    readyHint: "Voucher yang sudah berisi paket, tinggal jual.",
    accessoryHint: "Barang fisik dari stok — untung dihitung dari HPP FIFO.",
    accessoryTab: "Aksesoris",
    fuelTab: "Bensin eceran",
    fuelHint: "Liter atau jerigen dari stok — untung dari HPP FIFO.",
    fuelQtyHint: "Jumlah unit eceran (mis. liter).",
    fuelInterimTitle: "Belum ada varian bensin di stok?",
    fuelInterimBody:
      "Sementara: Catat → Uang keluar (Kas, Lainnya) saat beli ke SPBU/toko; Catat → Uang masuk (Kas, Bensin eceran) saat jual. Saldo Payzone tidak dipakai untuk bensin fisik.",
    marginPreview: "Perkiraan untung",
    emptyStokAdminHint: "Minta admin mengatur varian dan stok di menu Stok.",
    emptyAll: {
      title: "Belum ada varian stok",
      body: "Admin perlu menambah varian (voucher, aksesoris, bensin, dll.) dan terima stok untuk cabang aktif.",
    },
    emptyAct: {
      title: "Belum ada voucher kosong",
      body: "Admin: tambah varian voucher kosong di menu Stok, lalu terima stok untuk cabang ini.",
    },
    emptyReady: {
      title: "Belum ada voucher sudah jadi",
      body: "Admin: tambah varian voucher sudah jadi, terima stok, dan isi HPP per lembar (FIFO).",
    },
    emptyAccessory: {
      title: "Belum ada aksesoris",
      body: "Admin: tambah varian aksesoris di menu Stok, lalu terima stok untuk cabang ini.",
    },
    emptyFuel: {
      title: "Belum ada bensin eceran di stok",
      body: "Admin: tambah varian bensin eceran di menu Stok (terima stok + bayar dari kas laci).",
    },
  },
  profile: {
    title: "Profil akun",
    subtitle: "Kelola email login dan password Anda.",
    menuAccountInfo: "Info akun",
    menuLogout: "Keluar",
    currentPasswordHint: "Wajib untuk mengubah email atau password.",
    emailLabel: "Email login baru",
    emailPlaceholder: "kasir@konteranda.com",
    newPasswordLabel: "Password baru",
    newPasswordConfirm: "Ulangi password baru",
    saveEmail: "Simpan email",
    savePassword: "Simpan password",
    logout: "Keluar dari akun",
    successEmail: "Email berhasil diperbarui.",
    successPassword: "Password berhasil diperbarui.",
    passwordMismatch: "Password baru tidak sama.",
  },
  admin: {
    saldoSubtitle: "Atur saldo awal dan penyesuaian per Kas / PPOB / rekening.",
    pinjamSaldoTitle: "Pinjam saldo antar cabang",
    pinjamSaldoSubtitle:
      "Catat setelah transfer nyata di Payzone/kas. Pemberi = saldo keluar; penerima = saldo masuk.",
    pinjamSaldoFlowIntro:
      "Alur catatan (sesuai mutasi saldo di Qora Book):",
    pinjamSaldoFlowSteps: [
      "Beli/top-up saldo Payzone untuk akun pusat: menu Catat (cabang aktif Pusat), bukan menu ini — lihat Panduan bagian Pusat & Payzone.",
      "Lakukan transfer nyata dulu di Payzone / kas / bank antar cabang (mis. Payzone pusat → Payzone cabang).",
      "Pemberi pinjaman: cabang yang saldonya berkurang (uang keluar).",
      "Penerima pinjaman: cabang yang saldonya bertambah (uang masuk).",
      "Pelunasan: penerima mengembalikan ke pemberi — gunakan tombol di tabel (bukan Batalkan di Laporan).",
    ] as const,
    pinjamSaldoNotForDeposit:
      "Menu ini untuk alokasi saldo antar cabang setelah transfer nyata — bukan untuk deposit/pembelian saldo langsung ke agregator Payzone.",
    pinjamSaldoLenderBranch: "Cabang pemberi pinjaman",
    pinjamSaldoLenderBranchHint: "Cabang yang mengirim saldo — akun di bawah akan berkurang.",
    pinjamSaldoLenderAccount: "Akun pemberi (saldo keluar)",
    pinjamSaldoBorrowerBranch: "Cabang penerima pinjaman",
    pinjamSaldoBorrowerBranchHint: "Cabang yang menerima saldo — akun di bawah akan bertambah.",
    pinjamSaldoBorrowerAccount: "Akun penerima (saldo masuk)",
    pinjamSaldoTableLender: "Pemberi",
    pinjamSaldoTableBorrower: "Penerima",
    pinjamSaldoTableAccounts: "Mutasi akun",
    pinjamSaldoSettleLead:
      "Penerima mengembalikan saldo ke pemberi (kebalikan saat pinjam):",
    pinjamSaldoAmountHint: "Nominal yang benar-benar dipindahkan antar akun.",
    pinjamSaldoRefHint: "ID transaksi Payzone atau bukti transfer — opsional.",
    pinjamSaldoCreateButton: "Catat pinjaman baru",
    openingHint: "Saldo saat pertama kali pakai Qora Book di sumber ini.",
    targetHint: "Sesuaikan jika saldo di app tidak sama dengan catatan.",
    notePlaceholder: "Koreksi setelah cek Payzone",
    usersSubtitle: "Tambah kasir atau admin per cabang.",
    userActionMenu: "Aksi",
    userEditTitle: "Ubah data pengguna",
    userDeactivateConfirm:
      "Nonaktifkan akun ini? Pengguna tidak bisa masuk sampai diaktifkan lagi.",
    userActivateConfirm: "Aktifkan kembali akun ini?",
    userNewPasswordHint: "Kosongkan jika tidak ingin mengubah password.",
    userBranchesHint:
      "Centang semua cabang tempat kasir bisa kerja (rolling). Saldo & transaksi mengikuti cabang aktif di bar atas.",
    accountsSubtitle:
      "Tambah rekening atau saldo PPOB sendiri per cabang aktif. Atur nominal awal di menu Saldo.",
    accountKindHint: "Kas, PPOB, rekening, atau agen Lakupandai.",
    accountDeleteConfirm:
      "Hapus akun ini? Hanya bisa jika belum ada transaksi atau dipakai stok voucher.",
    branchesSubtitle: "Kelola nama cabang konter — dipakai saat atur pengguna dan stok.",
    branchNameHint: "Nama unik, mis. Pusat atau Cabang Sudirman.",
    branchDeleteConfirm: "Hapus cabang ini? Hanya bisa jika tidak ada pengguna, stok, atau riwayat penjualan.",
    settingsSubtitle: "Profil usaha, email OTP, SMTP, dan asisten AI (OpenAI).",
    orgProfileSectionTitle: "Profil usaha",
    orgProfileSectionHint:
      "Nama tampil di laporan internal. Kode usaha dipakai kasir saat login (tidak bisa diubah di sini).",
    orgNameLabel: "Nama usaha / konter",
    orgSlugLabel: "Kode usaha (login)",
    assistantSectionTitle: "AI Asisten (OpenAI)",
    assistantSectionHint:
      "Kasir dan admin bisa bertanya cara pakai Qora Book lewat tombol Asisten di bar atas. API key disimpan terenkripsi.",
    assistantEnabledLabel: "Aktifkan asisten AI",
    assistantApiKeyHint:
      "Kosongkan jika tidak mengubah kunci yang sudah tersimpan. Wajib ada kunci saat asisten aktif.",
    assistantModelHint: "Disarankan gpt-4o-mini untuk biaya lebih ringan.",
    assistantSave: "Simpan pengaturan AI",
    assistantChatTitle: "Asisten Qora Book",
    assistantChatPlaceholder: "Tanya cara catat pulsa, pinjam saldo, dll.",
    assistantChatDisclaimer:
      "Jawaban AI bisa salah — selalu cek menu Panduan atau tanya admin.",
    assistantTopBarLabel: "Asisten",
    laporanSubtitle: "Ringkasan uang masuk/keluar dan untung per hari.",
    stokSubtitle:
      "Varian fisik (voucher, aksesoris, bensin…), stok per cabang, dan profil act untuk kasir.",
    userNamePlaceholder: "Budi Santoso",
    userEmailPlaceholder: "kasir@konteranda.com",
    userHpPlaceholder: "081234567890",
    userPasswordHint: "Minimal 8 karakter — kasir pakai untuk masuk.",
    userInviteHint:
      "Password awal dibuat otomatis dan dikirim ke email di atas. SMTP harus sudah diatur di menu Pengaturan.",
    userInviteSent: "Akun dibuat — password awal dikirim ke email pengguna.",
    smtpHostHint: "Mis. smtp.gmail.com atau smtp host penyedia email.",
    smtpHostPlaceholder: "smtp.gmail.com",
    smtpPortHint: "Biasanya 587 (TLS) atau 465 (SSL).",
    smtpUserHint: "Akun login ke server SMTP.",
    smtpFromHint: "Alamat yang tampil sebagai pengirim OTP.",
    smtpTestHint: "Kirim email percobaan untuk memastikan OTP bisa terkirim.",
    laporanBranchSummaryTitle: "Ringkasan semua cabang",
    laporanBranchSummaryHint:
      "Rentang tanggal mengikuti filter di atas. Termasuk cabang tanpa transaksi (angka 0). Ringkasan per hari di bawah hanya cabang aktif.",
    laporanFromHint: "Awal rentang laporan (termasuk hari ini).",
    laporanProfitColumn: "Komisi / untung",
    laporanTimezoneHint:
      "Batas hari di Laporan mengikuti zona waktu di Pengaturan. Tanggal filter = kalender di zona tersebut.",
    reportTimezoneLabel: "Zona waktu laporan",
    reportTimezoneFieldHint:
      "Hari ini dan ringkasan per hari memotong transaksi menurut kalender zona ini (bukan UTC browser).",
    billingOnlinePaymentDisabled:
      "Pembayaran online belum aktif di server ini. Hubungi penyedia Qora Book untuk memperpanjang atau upgrade paket.",
    billingPayButton: "Bayar via Midtrans",
    billingPayButtonDisabled: "Sementara tidak tersedia",
    billingCheckoutErrorGeneric:
      "Pembayaran tidak dapat diproses. Coba lagi nanti atau hubungi penyedia layanan Anda.",
    reportTimezoneSectionTitle: "Laporan & zona waktu",
    laporanTotalInHint:
      "Jumlah kolom nominal masuk (belum termasuk komisi di kolom fee). Untuk arus kas ke akun, lihat dampak saldo per baris.",
    laporanTransactionLimitHint:
      "Menampilkan paling banyak 500 transaksi terbaru dalam rentang — persempit tanggal jika ada yang hilang.",
    laporanVoidHint:
      "Batalkan = salah catat: transaksi jadi Dibatalkan (saldo & stok dibalik, tanpa baris pembalik baru). Refund = uang keluar ke pelanggan; stok tetap terjual.",
    laporanVoidReasonHint: "Jelaskan kenapa transaksi dibatalkan — untuk jejak admin.",
    laporanRefundHint: "Refund hanya dari baris uang masuk. Stok tidak dikembalikan otomatis.",
    laporanDetailTitle: "Detail transaksi",
    laporanTransactionIdHint:
      "ID transaksi Qora (TRX-…) unik per cabang — beda dengan ID Payzone di kolom referensi.",
    laporanGroupVoidHint:
      "Batalkan menandai semua baris grup ini sebagai Dibatalkan (mis. PPOB keluar + kas masuk sekaligus).",
    laporanBalanceImpact: "Dampak saldo",
    laporanSaleItemLabel: "Barang / varian",
    laporanSaleProfileLabel: "Profil isi kuota",
    laporanSaleSupplierLabel: "Penitip",
    laporanSaleQtyLabel: "Jumlah",
    laporanSaleQtyUnit: "lembar",
    laporanSaleSettleHint: "Transaksi setor modal ke penitip untuk barang ini.",
    laporanAuditSaldoHint:
      "Jika saldo masih salah (mis. setelah batalkan versi lama), jalankan scripts/fix-legacy-koreksi-batal.sql lalu sesuaikan di menu Saldo bila perlu.",
    reconSubtitle:
      "Cocokkan saldo Qora dengan Payzone/kas fisik — simpan snapshot riil per tanggal.",
    reconDateHint: "Tanggal untuk menyimpan saldo riil yang Anda ketik (bukan historis transaksi).",
    reconComputedHint:
      "Saldo Qora dihitung dari transaksi aktif saat ini. Isi saldo riil dari app/rekening, lalu Simpan atau Sesuaikan.",
    reconAdjustNote: "Rekonsiliasi — selaraskan dengan saldo riil",
    stockOpnameSubtitle:
      "Cocokkan stok Qora dengan hasil hitung fisik — simpan snapshot riil per tanggal (bukan titip jual).",
    stockOpnameComputedHint:
      "Stok Qora saat ini per varian. Isi stok riil dari hitungan fisik, lalu Simpan atau Sesuaikan.",
    stockOpnameAdjustNote: "Opname — selaraskan dengan stok riil",
    variantNameHint: "Nama yang muncul di layar kasir, mis. Voucher kosong XL.",
    variantCostHint: "HPP / modal per lembar dalam rupiah.",
    profileActHint: "Shortcut di menu Voucher — isi nominal PPOB & jual otomatis.",
    feeRecSubtitle:
      "Atur komisi rekomendasi per jenis transaksi dan rentang nominal — kasir tetap bisa ubah manual.",
    feeRecRangeHint:
      "Rentang nominal inklusif, mis. 1.000 – 50.000 → komisi 2.000 untuk pulsa.",
    feeRecAmountMin: "Nominal minimal (Rp)",
    feeRecAmountMax: "Nominal maksimal (Rp)",
    feeRecFee: "Komisi rekomendasi (Rp)",
    feeRecDeleteConfirm: "Hapus aturan rekomendasi ini?",
    searchPlaceholder: "Cari…",
    addVariant: "Tambah varian",
    receiveStock: "Terima stok",
    addProfileAct: "Tambah profil act",
    addUser: "Tambah pengguna",
    addBranch: "Tambah cabang",
    addAccount: "Tambah akun",
    addFeeRule: "Tambah aturan",
    receiveTitip: "Terima titip",
    adjustBalance: "Sesuaikan saldo",
    saveOpening: "Saldo awal",
    fifoHint:
      "Stok masuk pakai FIFO — HPP batch pertama yang laku duluan saat jual.",
    receiveStockHint:
      "Tambah qty ke stok cabang. Voucher jadi & aksesoris: HPP per lembar. Bensin: total bayar + kas laci (uang keluar otomatis).",
    receiveFuelTotalHint:
      "Total yang Anda bayar ke SPBU/toko — HPP per unit dihitung otomatis.",
    receiveFuelCashHint: "Hanya Kas laci — jangan pakai Saldo Payzone untuk beli bensin fisik.",
    receiveFuelNoCash:
      "Belum ada akun Kas untuk cabang ini. Tambah di menu Daftar akun / Saldo dulu.",
  },
  platform: {
    tenants: {
      pageSubtitle: "Kelola usaha konter yang terdaftar",
      colBusiness: "Usaha",
      colCode: "Kode",
      colPlan: "Paket",
      colBranches: "Cabang",
      colUsers: "Pengguna",
      colStatus: "Status",
      colActions: "Aksi",
      statusActive: "Aktif",
      statusSuspended: "Ditangguhkan",
      billingActive: "Aktif",
      billingTrialing: "Uji coba",
      billingPastDue: "Jatuh tempo",
      billingCancelled: "Dibatalkan",
      btnAssignPlan: "Atur paket",
      btnSuspend: "Tangguhkan",
      btnActivate: "Aktifkan",
      suspendConfirm: "Tangguhkan usaha ini? Pengguna tidak bisa masuk sampai diaktifkan lagi.",
      planModalTitle: "Atur paket usaha",
      planLabel: "Paket",
      planExpiresLabel: "Berlaku sampai",
      planExpiresHint:
        "Opsional. Kosongkan untuk paket gratis atau tanpa batas. Jika kosong pada paket berbayar, sistem menghitung dari durasi paket.",
      billingStatusLabel: "Status tagihan",
      savePlan: "Simpan paket",
      planSaved: "Paket usaha diperbarui",
    },
  },
} as const;

export function productTypeHint(value: string): string {
  return productTypeHints[value] ?? copy.transaction.productHint;
}