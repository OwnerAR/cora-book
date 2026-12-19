"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { QoraAdminLayout } from "@/components/layout/QoraAdminLayout";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import { SessionUserProvider } from "@/components/session/SessionUserContext";
import { getMe, logout } from "@/lib/api";
import { AUTH_UNAUTHORIZED_EVENT } from "@/lib/authSession";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { useSessionIdleTimeout } from "@/hooks/useSessionIdleTimeout";
import type { User } from "@/lib/types";

const SESSION_IDLE_MINUTES = 120;

export function PlatformGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const goLogin = useCallback(
    (reason?: string) => {
      const q = reason ? `?reason=${encodeURIComponent(reason)}` : "";
      router.replace(`/login${q}`);
    },
    [router],
  );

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
      if (isActive()) goLogin();
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [router, goLogin]);

  useEffect(() => {
    const onUnauthorized = () => {
      if (user) void logout().finally(() => goLogin());
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    return () =>
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
  }, [user, goLogin]);

  useSessionIdleTimeout(user ? SESSION_IDLE_MINUTES : 0, () => {
    void logout().finally(() => goLogin("idle"));
  });

  async function onLogout() {
    await logout();
    goLogin();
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
      <SessionUserProvider user={user} setUser={setUser}>
        <RealtimeProvider user={user}>
          <AssistantProvider>
            <QoraAdminLayout
              user={user}
              cabangOptions={[]}
              onCabangChange={() => {}}
              onLogout={() => void onLogout()}
            >
              {children}
            </QoraAdminLayout>
          </AssistantProvider>
        </RealtimeProvider>
      </SessionUserProvider>
    </FlashProvider>
  );
}