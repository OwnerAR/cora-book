"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { QoraAdminLayout } from "@/components/layout/QoraAdminLayout";
import { ProfileModal } from "@/components/ProfileModal";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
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
      <p className="py-12 text-center text-gray-500 dark:text-gray-400">
        Memuat sesi…
      </p>
    );
  }

  if (!user) return null;

  const cabangOptions = user.cabangOptions ?? [];

  return (
    <FlashProvider>
      <RealtimeProvider user={user}>
        <AssistantProvider>
          <QoraAdminLayout
            user={user}
            cabangOptions={cabangOptions}
            onCabangChange={(id) => void onCabangChange(id)}
            onOpenProfile={() => setProfileOpen(true)}
            onLogout={() => void onLogout()}
            mainKey={branchEpoch}
          >
            {children}
          </QoraAdminLayout>
          {profileOpen && (
            <ProfileModal
              key={user.id}
              open
              user={user}
              onClose={() => setProfileOpen(false)}
              onUserUpdated={(u) => setUser(u)}
            />
          )}
        </AssistantProvider>
      </RealtimeProvider>
    </FlashProvider>
  );
}