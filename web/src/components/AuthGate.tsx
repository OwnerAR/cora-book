"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppSidebar } from "@/components/AppSidebar";
import { ProfileModal } from "@/components/ProfileModal";
import { getMe, logout } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { User } from "@/lib/types";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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
    <div className="flex min-h-screen bg-zinc-100">
      <AppSidebar
        user={user}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onOpenProfile={() => setProfileOpen(true)}
      />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 md:hidden">
          <button
            type="button"
            aria-label="Buka menu"
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            onClick={() => setMobileNavOpen(true)}
          >
            Menu
          </button>
          <span className="font-semibold text-zinc-900">Qora Book</span>
        </header>
        <main className="min-w-0 flex-1 overflow-auto">{children}</main>
      </div>
      {profileOpen && (
        <ProfileModal
          key={user.id}
          open
          user={user}
          onClose={() => setProfileOpen(false)}
          onUserUpdated={(u) => setUser(u)}
          onLogout={() => void onLogout()}
        />
      )}
    </div>
  );
}