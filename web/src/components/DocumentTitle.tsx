"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const titles: Record<string, string> = {
  "/": "Catat - Qora Book",
  "/transaksi": "Transaksi - Qora Book",
  "/lakupandai": "Laku Pandai - Qora Book",
  "/titip-jual": "Titip Jual - Qora Book",
  "/jual-stok": "Jual Stok - Qora Book",
  "/panduan": "Panduan - Qora Book",
  "/profil": "Profil - Qora Book",
  "/notifikasi": "Notifikasi - Qora Book",
  "/admin/cabang": "Cabang - Qora Book",
  "/admin/users": "Pengguna - Qora Book",
  "/admin/billing": "Paket & Tagihan - Qora Book",
  "/admin/rekomendasi-komisi": "Rekomendasi Komisi - Qora Book",
  "/admin/daftar-akun": "Daftar Akun - Qora Book",
  "/admin/saldo": "Saldo - Qora Book",
  "/admin/rekonsiliasi": "Rekonsiliasi - Qora Book",
  "/admin/pinjam-saldo": "Pinjam Saldo - Qora Book",
  "/admin/laporan": "Laporan - Qora Book",
  "/admin/stok-voucher": "Stok - Qora Book",
  "/admin/settings": "Pengaturan - Qora Book",
  "/platform/tenants": "Tenant - Qora Book",
  "/platform/plans": "Paket Harga - Qora Book",
  "/platform/invoices": "Pembayaran - Qora Book",
  "/platform/settings": "Pengaturan Platform - Qora Book",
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
