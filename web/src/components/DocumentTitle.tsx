"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const titles: Record<string, string> = {
  "/": "Qora Book - Catat",
  "/transaksi": "Qora Book - Transaksi",
  "/lakupandai": "Qora Book - Laku Pandai",
  "/titip-jual": "Qora Book - Titip Jual",
  "/jual-stok": "Qora Book - Jual Stok",
  "/panduan": "Qora Book - Panduan",
  "/profil": "Qora Book - Profil",
  "/notifikasi": "Qora Book - Notifikasi",
  "/admin/cabang": "Qora Book - Cabang",
  "/admin/users": "Qora Book - Pengguna",
  "/admin/billing": "Qora Book - Paket & Tagihan",
  "/admin/rekomendasi-komisi": "Qora Book - Rekomendasi Komisi",
  "/admin/daftar-akun": "Qora Book - Daftar Akun",
  "/admin/saldo": "Qora Book - Saldo",
  "/admin/rekonsiliasi": "Qora Book - Rekonsiliasi",
  "/admin/pinjam-saldo": "Qora Book - Pinjam Saldo",
  "/admin/laporan": "Qora Book - Laporan",
  "/admin/stok-voucher": "Qora Book - Stok",
  "/admin/settings": "Qora Book - Pengaturan",
  "/platform/tenants": "Qora Book - Tenant",
  "/platform/plans": "Qora Book - Paket Harga",
  "/platform/invoices": "Qora Book - Pembayaran",
  "/platform/settings": "Qora Book - Pengaturan Platform",
};

function getTitle(path: string): string {
  if (titles[path]) return titles[path];
  // Match prefixes for nested paths
  for (const [route, title] of Object.entries(titles)) {
    if (path.startsWith(route + "/")) return title;
  }
  return "Qora Book";
}

export function DocumentTitle() {
  const pathname = usePathname();
  useEffect(() => {
    document.title = getTitle(pathname);
  }, [pathname]);
  return null;
}
