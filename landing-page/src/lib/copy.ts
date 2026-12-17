export const copy = {
  meta: {
    title: "Qora Book — Pembukuan konter pulsa",
    description:
      "Catat uang masuk, uang keluar, dan sisa saldo per sumber dana. Dirancang untuk operator konter, tanpa istilah akuntansi yang membingungkan.",
  },
  nav: {
    features: "Fitur",
    pricing: "Harga",
    faq: "FAQ",
    login: "Masuk",
    register: "Daftar usaha",
    contact: "Hubungi kami",
  },
  hero: {
    eyebrow: "Pembukuan untuk konter pulsa",
    title: "Kelola uang konter tanpa jurnal rumit",
    subtitle:
      "Pulsa, PPOB, voucher fisik, kas, dan rekening — semua tercatat jelas. Entri cepat di kasir, laporan harian untuk pemilik usaha.",
    ctaPrimary: "Mulai gratis",
    ctaSecondary: "Sudah punya akun? Masuk",
  },
  features: {
    title: "Dibuat untuk keseharian konter",
    subtitle: "Istilah sederhana: uang masuk, uang keluar, sisa saldo, dan untung.",
    items: [
      {
        title: "Sisa saldo per sumber",
        body: "Pisahkan saldo PPOB, kas fisik, rekening, dan Lakupandai. Tidak digabung jadi satu angka membingungkan.",
      },
      {
        title: "Pulsa, PPOB & tagihan",
        body: "Catat transaksi digital dengan margin dan referensi ID dari agregator bila perlu.",
      },
      {
        title: "Voucher fisik",
        body: "Stok voucher kosong dan sudah jadi, termasuk modal ganda saat isi kuota lewat app PPOB.",
      },
      {
        title: "Multi cabang",
        body: "Satu usaha, beberapa lokasi — operator pindah cabang dari bar atas.",
      },
      {
        title: "Laporan harian",
        body: "Lihat arus kas dan ringkasan per kategori tanpa membuka spreadsheet.",
      },
      {
        title: "Entri cepat",
        body: "Form singkat untuk kasir sibuk — target kurang dari 30 detik per transaksi.",
      },
    ],
  },
  how: {
    title: "Mulai dalam tiga langkah",
    steps: [
      {
        title: "Daftar usaha",
        body: "Buat akun admin, dapatkan kode usaha untuk login kasir.",
      },
      {
        title: "Catat transaksi",
        body: "Pilih sumber uang, produk, nominal — selesai.",
      },
      {
        title: "Cek laporan",
        body: "Pantau sisa saldo dan untung per hari atau minggu.",
      },
    ],
  },
  pricing: {
    title: "Paket harga",
    subtitle: "Harga transparan. Upgrade kapan saja dari aplikasi setelah login.",
    perMonth: "per bulan",
    free: "Gratis",
    branches: "cabang",
    users: "pengguna",
    cta: "Mulai",
    error: "Paket harga belum dapat dimuat. Coba refresh atau hubungi kami.",
    unlimitedDuration: "Tanpa batas waktu",
  },
  faq: {
    title: "Pertanyaan umum",
    items: [
      {
        q: "Apa itu kode usaha?",
        a: "Kode singkat untuk login bersama email dan sandi. Setiap kasir memakai kode yang sama; data tetap terpisah per usaha.",
      },
      {
        q: "Apakah perlu paham debit/kredit?",
        a: "Tidak. Qora Book memakai bahasa uang masuk dan uang keluar. Mode lanjutan ada untuk yang sudah terbiasa akuntansi.",
      },
      {
        q: "Bagaimana cara bayar paket berbayar?",
        a: "Setelah login sebagai admin, buka Paket & tagihan di aplikasi untuk checkout aman lewat Midtrans.",
      },
      {
        q: "Data saya aman?",
        a: "Setiap usaha terisolasi di satu instalasi. Akses mengikuti peran admin atau kasir dengan sesi terenkripsi.",
      },
    ],
  },
  footer: {
    tagline: "Pembukuan konter pulsa yang mudah dipakai setiap hari.",
    login: "Masuk ke aplikasi",
  },
} as const;