"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { getAuthConfig } from "@/lib/api";
import { ensureFirebaseAnalytics, trackPageView } from "@/lib/firebase/client";
import type { Analytics } from "firebase/analytics";

let configPromise: ReturnType<typeof getAuthConfig> | null = null;

function loadAuthConfig() {
  if (!configPromise) configPromise = getAuthConfig();
  return configPromise;
}

export function FirebaseAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const cfg = await loadAuthConfig();
        const fb = cfg.firebaseApp;
        if (!fb?.enabled) return;
        const result = await ensureFirebaseAnalytics(fb, "qora-app");
        if (cancelled || !result) return;
        setAnalytics(result.analytics);
      } catch {
        // Analytics opsional.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!analytics) return;
    const q = searchParams.toString();
    const path = q ? `${pathname}?${q}` : pathname;
    trackPageView(analytics, path);
  }, [analytics, pathname, searchParams]);

  return null;
}