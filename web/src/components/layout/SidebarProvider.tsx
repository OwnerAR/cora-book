"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";

const STORAGE_KEY = "qora-sidebar-collapsed";
const STORAGE_EVENT = "qora-sidebar-collapsed-change";

function getStoredCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribeCollapsed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

type SidebarContextValue = {
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggleMobile: () => void;
  toggleSidebar: () => void;
  isMobile: boolean;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const storedCollapsed = useSyncExternalStore(
    subscribeCollapsed,
    getStoredCollapsed,
    () => false,
  );
  const [collapsedOverride, setCollapsedOverride] = useState<boolean | null>(
    null,
  );
  const collapsed = collapsedOverride ?? storedCollapsed;
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = isMobile && mobileOpenPath === pathname;

  const setCollapsed = useCallback((value: boolean) => {
    setCollapsedOverride(value);
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed(!collapsed);
  }, [collapsed, setCollapsed]);

  const setMobileOpen = useCallback(
    (open: boolean) => setMobileOpenPath(open ? pathname : null),
    [pathname],
  );

  const toggleMobile = useCallback(() => {
    setMobileOpenPath((current) => (current === pathname ? null : pathname));
  }, [pathname]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) toggleMobile();
    else toggleCollapsed();
  }, [isMobile, toggleCollapsed, toggleMobile]);

  const value = useMemo(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      toggleMobile,
      toggleSidebar,
      isMobile,
    }),
    [
      collapsed,
      mobileOpen,
      isMobile,
      setMobileOpen,
      setCollapsed,
      toggleCollapsed,
      toggleMobile,
      toggleSidebar,
    ],
  );

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("useSidebar harus dipakai di dalam SidebarProvider");
  }
  return ctx;
}