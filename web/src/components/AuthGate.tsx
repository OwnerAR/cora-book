"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppSidebar } from "@/components/AppSidebar";
import { AppTopBar } from "@/components/AppTopBar";
import { AppFooter } from "@/components/AppFooter";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { ProfileModal } from "@/components/ProfileModal";
import { getMe, logout, patchActiveCabang } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { User } from "@/lib/types";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [branchEpoch, setBranchEpoch] = useState(0);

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

  async function onCabangChange(cabangId: string) {
    if (!cabangId || cabangId === user?.cabangId) return;
    const me = await patchActiveCabang(cabangId);
    setUser(me);
    setBranchEpoch((n) => n + 1);
  }

  if (loading) {
    return (
      <p className="text-center text-zinc-600 py-12">Memuat sesi…</p>
    );
  }

  if (!user) return null;

  const cabangOptions = user.cabangOptions ?? [];

  return (
    <FlashProvider>
    <div className="flex h-screen overflow-hidden bg-zinc-100">
      <AppSidebar
        user={user}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopBar
          user={user}
          cabangOptions={cabangOptions}
          onCabangChange={(id) => void onCabangChange(id)}
          onOpenMenu={() => setMobileNavOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onLogout={() => void onLogout()}
        />
        <main key={branchEpoch} className="min-w-0 flex-1 overflow-y-auto">
          {children}
        </main>
        <AppFooter />
      </div>
      {profileOpen && (
        <ProfileModal
          key={user.id}
          open
          user={user}
          onClose={() => setProfileOpen(false)}
          onUserUpdated={(u) => setUser(u)}
        />
      )}
    </div>
    </FlashProvider>
  );
}