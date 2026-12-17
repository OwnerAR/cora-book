import type { ComponentType } from "react";
import {
  IconAkun,
  IconBell,
  IconCabang,
  IconCatat,
  IconKomisi,
  IconLakupandai,
  IconLaporan,
  IconTitip,
  IconPanduan,
  IconRekonsiliasi,
  IconSaldo,
  IconSettings,
  IconStok,
  IconTransaksi,
  IconUsers,
  IconVoucher,
} from "@/components/NavIcons";

export type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

export const operatorNav: NavItem[] = [
  { href: "/", label: "Catat", icon: IconCatat },
  { href: "/transaksi", label: "Transaksi", icon: IconTransaksi },
  { href: "/lakupandai", label: "Laku Pandai", icon: IconLakupandai },
  { href: "/titip-jual", label: "Titip jual", icon: IconTitip },
  { href: "/jual-stok", label: "Jual stok", icon: IconVoucher },
  { href: "/panduan", label: "Panduan", icon: IconPanduan },
  { href: "/notifikasi", label: "Notifikasi", icon: IconBell },
];

export const platformNav: NavItem[] = [
  { href: "/platform/tenants", label: "Tenant", icon: IconUsers },
  { href: "/platform/plans", label: "Paket harga", icon: IconKomisi },
  { href: "/platform/invoices", label: "Pembayaran", icon: IconLaporan },
  { href: "/platform/settings", label: "Pengaturan", icon: IconSettings },
];

export const adminNav: NavItem[] = [
  { href: "/admin/cabang", label: "Cabang", icon: IconCabang },
  { href: "/admin/users", label: "Pengguna", icon: IconUsers },
  { href: "/admin/billing", label: "Paket & tagihan", icon: IconKomisi },
  { href: "/admin/rekomendasi-komisi", label: "Rekomendasi komisi", icon: IconKomisi },
  { href: "/admin/daftar-akun", label: "Sumber uang", icon: IconAkun },
  { href: "/admin/saldo", label: "Kelola saldo", icon: IconSaldo },
  { href: "/admin/rekonsiliasi", label: "Rekonsiliasi", icon: IconRekonsiliasi },
  { href: "/admin/pinjam-saldo", label: "Pinjam saldo", icon: IconCabang },
  { href: "/admin/laporan", label: "Laporan", icon: IconLaporan },
  { href: "/admin/stok-voucher", label: "Stok", icon: IconStok },
  { href: "/admin/settings", label: "Pengaturan", icon: IconSettings },
];

export function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}