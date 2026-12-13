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

export const adminNav: NavItem[] = [
  { href: "/admin/cabang", label: "Cabang", icon: IconCabang },
  { href: "/admin/users", label: "Pengguna", icon: IconUsers },
  { href: "/admin/rekomendasi-komisi", label: "Rekomendasi komisi", icon: IconKomisi },
  { href: "/admin/daftar-akun", label: "Daftar akun", icon: IconAkun },
  { href: "/admin/saldo", label: "Saldo", icon: IconSaldo },
  { href: "/admin/rekonsiliasi", label: "Rekonsiliasi", icon: IconSaldo },
  { href: "/admin/pinjam-saldo", label: "Pinjam saldo", icon: IconCabang },
  { href: "/admin/laporan", label: "Laporan", icon: IconLaporan },
  { href: "/admin/stok-voucher", label: "Stok", icon: IconStok },
  { href: "/admin/settings", label: "Pengaturan", icon: IconSettings },
];

export function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}