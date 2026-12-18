"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { QoraAdminLayout } from "@/components/layout/QoraAdminLayout";
import { ProfileModal } from "@/components/ProfileModal";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import { getMe, logout } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { User } from "@/lib/types";

export function PlatformGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      if (me.role !== "super_admin") {
        router.replace("/");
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

  if (loading) {
    return (
      <p className="py-12 text-center text-gray-500 dark:text-gray-400">
        Memuat panel platform…
      </p>
    );
  }
  if (!user) return null;

  return (
    <FlashProvider>
      <RealtimeProvider user={user}>
        <AssistantProvider>
          <QoraAdminLayout
            user={user}
            cabangOptions={[]}
            onCabangChange={() => {}}
            onOpenProfile={() => setProfileOpen(true)}
            onLogout={() => void onLogout()}
          >
            {children}
          </QoraAdminLayout>
          {profileOpen && (
            <ProfileModal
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