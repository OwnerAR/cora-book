"use client";

import { useEffect, useRef } from "react";

const ACTIVITY_EVENTS = [
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "visibilitychange",
] as const;

/** Logout jika tidak ada aktivitas pengguna dalam `idleMinutes` (UX; backend juga validasi idle). */
export function useSessionIdleTimeout(
  idleMinutes: number,
  onIdle: () => void,
) {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (idleMinutes <= 0) return;

    let timeoutId: number | undefined;
    const deadlineMs = idleMinutes * 60 * 1000;

    const reset = () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        onIdleRef.current();
      }, deadlineMs);
    };

    const onActivity = () => {
      if (document.visibilityState === "hidden") return;
      reset();
    };

    for (const ev of ACTIVITY_EVENTS) {
      window.addEventListener(ev, onActivity, { passive: true });
    }
    reset();

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      for (const ev of ACTIVITY_EVENTS) {
        window.removeEventListener(ev, onActivity);
      }
    };
  }, [idleMinutes]);
}