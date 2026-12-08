"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getMe, logout } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { User } from "@/lib/types";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      setUser(me);
    } catch {
      if (isActive()) router.replace("/login");
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [router]);

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  if (loading) {
    return (
      <p className="text-center text-zinc-600 py-12">Memuat sesi…</p>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-zinc-100">
      <nav className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="text-sm">
            <span className="font-medium text-zinc-900">{user.nama}</span>
            <span className="text-zinc-500">
              {" "}
              · {user.cabangName ?? "Cabang"} · {user.role}
            </span>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href="/" className="text-zinc-700 hover:text-zinc-900">
              Beranda
            </Link>
            <Link href="/voucher" className="text-zinc-700 hover:text-zinc-900">
              Voucher
            </Link>
            {user.role === "admin" && (
              <>
                <Link
                  href="/admin/users"
                  className="text-zinc-700 hover:text-zinc-900"
                >
                  Pengguna
                </Link>
                <Link
                  href="/admin/saldo"
                  className="text-zinc-700 hover:text-zinc-900"
                >
                  Saldo
                </Link>
                <Link
                  href="/admin/laporan"
                  className="text-zinc-700 hover:text-zinc-900"
                >
                  Laporan
                </Link>
                <Link
                  href="/admin/stok-voucher"
                  className="text-zinc-700 hover:text-zinc-900"
                >
                  Stok voucher
                </Link>
                <Link
                  href="/admin/settings"
                  className="text-zinc-700 hover:text-zinc-900"
                >
                  Pengaturan
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => void onLogout()}
              className="text-red-700 hover:text-red-900"
            >
              Keluar
            </button>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}