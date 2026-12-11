"use client";

import { useSyncExternalStore } from "react";

const MD_BREAKPOINT = 768;

function mediaQuery() {
  return window.matchMedia(`(max-width: ${MD_BREAKPOINT - 1}px)`);
}

function subscribe(onChange: () => void) {
  const mq = mediaQuery();
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getSnapshot() {
  return mediaQuery().matches;
}

function getServerSnapshot() {
  return false;
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}