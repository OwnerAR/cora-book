"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppSidebar } from "@/components/AppSidebar";
import { AppTopBar } from "@/components/AppTopBar";
import { AppFooter } from "@/components/AppFooter";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { SidebarProvider } from "@/components/layout/SidebarProvider";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import { ProfileModal } from "@/components/ProfileModal";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { getMe, logout, patchActiveCabang } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { User } from "@/lib/types";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [branchEpoch, setBranchEpoch] = useState(0);

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      if (me.role === "super_admin") {
        router.replace("/platform/tenants");
        return;
      }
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
      <p className="py-12 text-center text-muted">Memuat sesi…</p>
    );
  }

  if (!user) return null;

  const cabangOptions = user.cabangOptions ?? [];

  return (
    <SidebarProvider>
      <FlashProvider>
        <RealtimeProvider user={user}>
          <AssistantProvider>
            <div className="flex h-screen overflow-hidden bg-background">
              <AppSidebar user={user} />
              <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <AppTopBar
                  user={user}
                  cabangOptions={cabangOptions}
                  onCabangChange={(id) => void onCabangChange(id)}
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
          </AssistantProvider>
        </RealtimeProvider>
      </FlashProvider>
    </SidebarProvider>
  );
}