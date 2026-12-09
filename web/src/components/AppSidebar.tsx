"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@/lib/types";

type NavItem = { href: string; label: string };

const operatorLinks: NavItem[] = [
  { href: "/", label: "Catat" },
  { href: "/voucher", label: "Voucher" },
];

const adminLinks: NavItem[] = [
  { href: "/admin/users", label: "Pengguna" },
  { href: "/admin/saldo", label: "Saldo" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/admin/stok-voucher", label: "Stok voucher" },
  { href: "/admin/settings", label: "Pengaturan" },
];

type AppSidebarProps = {
  user: User;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenProfile: () => void;
};

export function AppSidebar({
  user,
  mobileOpen,
  onCloseMobile,
  onOpenProfile,
}: AppSidebarProps) {
  const pathname = usePathname();

  const panel = (
    <aside className="flex h-full w-56 flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-4">
        <p className="font-bold text-zinc-900">Qora Book</p>
        <p className="text-xs text-zinc-500">Pembukuan konter</p>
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
      <div className="border-t border-zinc-200 p-3">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenProfile();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-zinc-100"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-medium text-white">
            {user.nama.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-zinc-900">
              {user.nama}
            </span>
            <span className="block truncate text-xs text-zinc-500">
              {user.cabangName ?? "Cabang"} · {user.role === "admin" ? "Admin" : "Kasir"}
            </span>
          </span>
        </button>
      </div>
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
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={`block rounded-lg px-3 py-2.5 ${
                active
                  ? "bg-zinc-900 font-medium text-white"
                  : "text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}