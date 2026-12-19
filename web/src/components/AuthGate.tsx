"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FlashProvider } from "@/components/flash/FlashProvider";
import { QoraAdminLayout } from "@/components/layout/QoraAdminLayout";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import { SessionUserProvider } from "@/components/session/SessionUserContext";
import { getMe, logout, patchActiveCabang } from "@/lib/api";
import { AUTH_UNAUTHORIZED_EVENT } from "@/lib/authSession";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { useSessionIdleTimeout } from "@/hooks/useSessionIdleTimeout";
import type { User } from "@/lib/types";

const SESSION_IDLE_MINUTES = 120;

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [branchEpoch, setBranchEpoch] = useState(0);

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
      if (me.role === "super_admin") {
        router.replace("/platform/tenants");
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

  const onIdleExpire = useCallback(() => {
    void logout().finally(() => goLogin("idle"));
  }, [goLogin]);

  useSessionIdleTimeout(user ? SESSION_IDLE_MINUTES : 0, onIdleExpire);

  async function onLogout() {
    await logout();
    goLogin();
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
      <SessionUserProvider user={user} setUser={setUser}>
        <RealtimeProvider user={user}>
          <AssistantProvider>
            <QoraAdminLayout
              user={user}
              cabangOptions={cabangOptions}
              onCabangChange={(id) => void onCabangChange(id)}
              onLogout={() => void onLogout()}
              mainKey={branchEpoch}
            >
              {children}
            </QoraAdminLayout>
          </AssistantProvider>
        </RealtimeProvider>
      </SessionUserProvider>
    </FlashProvider>
  );
}