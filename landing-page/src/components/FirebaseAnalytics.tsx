"use client";

import { useEffect, useRef } from "react";
import { getAuthConfig } from "@/lib/api";
import { ensureFirebaseAnalytics, trackPageView } from "@/lib/firebase/client";
import type { Analytics } from "firebase/analytics";

let configPromise: ReturnType<typeof getAuthConfig> | null = null;

export function FirebaseAnalytics() {
  const analyticsRef = useRef<Analytics | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        if (!configPromise) configPromise = getAuthConfig();
        const cfg = await configPromise;
        const fb = cfg.firebaseLanding;
        if (!fb?.enabled) return;
        const result = await ensureFirebaseAnalytics(fb, "qora-landing");
        if (!result) return;
        analyticsRef.current = result.analytics;
        trackPageView(result.analytics, window.location.pathname);
      } catch {
        // Opsional.
      }
    })();
  }, []);

  return null;
}