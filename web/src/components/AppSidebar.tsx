"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import {
  IconAkun,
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
  IconUsers,
  IconVoucher,
} from "@/components/NavIcons";
import { BrandLogo } from "@/components/BrandLogo";
import type { User } from "@/lib/types";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

const operatorLinks: NavItem[] = [
  { href: "/", label: "Catat", icon: IconCatat },
  { href: "/lakupandai", label: "Laku Pandai", icon: IconLakupandai },
  { href: "/titip-jual", label: "Titip jual", icon: IconTitip },
  { href: "/jual-stok", label: "Jual stok", icon: IconVoucher },
  { href: "/panduan", label: "Panduan", icon: IconPanduan },
];

const adminLinks: NavItem[] = [
  { href: "/admin/cabang", label: "Cabang", icon: IconCabang },
  { href: "/admin/users", label: "Pengguna", icon: IconUsers },
  { href: "/admin/rekomendasi-komisi", label: "Rekomendasi komisi", icon: IconKomisi },
  { href: "/admin/daftar-akun", label: "Daftar akun", icon: IconAkun },
  { href: "/admin/saldo", label: "Saldo", icon: IconSaldo },
  { href: "/admin/rekonsiliasi", label: "Rekonsiliasi", icon: IconSaldo },
  { href: "/admin/pinjam-saldo", label: "Pinjam saldo", icon: IconCabang },
  { href: "/admin/laporan", label: "Laporan", icon: IconLaporan },
  { href: "/admin/stok-voucher", label: "Stok voucher", icon: IconStok },
  { href: "/admin/settings", label: "Pengaturan", icon: IconSettings },
];

type AppSidebarProps = {
  user: User;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

export function AppSidebar({
  user,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();

  const panel = (
    <aside className="flex h-full w-56 flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-4">
        <BrandLogo className="h-9 w-auto" />
        <p className="mt-1 text-xs text-zinc-500">Pembukuan konter</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3 text-sm">
        <NavSection items={operatorLinks} pathname={pathname} onNavigate={onCloseMobile} />
        {user.role === "admin" && (
          <div className="mt-4">
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Admin
            </p>
            <NavSection
              items={adminLinks}
              pathname={pathname}
              onNavigate={onCloseMobile}
            />
          </div>
        )}
      </nav>
    </aside>
  );

  return (
    <>
      <div className="hidden h-screen shrink-0 md:flex">{panel}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-black/40"
            onClick={onCloseMobile}
          />
          <div className="relative h-full w-56 shadow-xl">{panel}</div>
        </div>
      )}
    </>
  );
}

function NavSection({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${
                active
                  ? "bg-brand font-medium text-white"
                  : "text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? "text-white" : "text-zinc-500"}`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}