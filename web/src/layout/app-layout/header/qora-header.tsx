"use client";

import { NotificationsModal } from "@/components/NotificationsModal";
import { useAssistant } from "@/components/assistant/AssistantProvider";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { useSidebar } from "@/components/ui/sidebar";
import { copy } from "@/lib/copy";
import type { Branch, User } from "@/lib/types";
import { MenuTwoIcon, XIcon } from "@/icons";
import { cn } from "@/utils";
import { useEffect, useRef, useState } from "react";

const p = copy.profile;

type QoraAppHeaderProps = {
  user: User;
  cabangOptions: Branch[];
  onCabangChange: (cabangId: string) => void;
  onOpenProfile: () => void;
  onLogout: () => void;
};

export default function QoraAppHeader({
  user,
  cabangOptions,
  onCabangChange,
  onOpenProfile,
  onLogout,
}: QoraAppHeaderProps) {
  const { openMobile, toggleSidebar } = useSidebar();
  const { unreadCount } = useRealtime();
  const assistant = useAssistant();
  const a = copy.admin;
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const isPlatformUser = user.role === "super_admin";
  const showCabangPicker =
    !isPlatformUser && (user.role === "admin" || cabangOptions.length > 1);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    function onPointer(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 flex w-full shrink-0 border-gray-200 bg-white xl:border-b dark:border-gray-800 dark:bg-gray-900">
      <div className="flex w-full grow flex-wrap items-center gap-2 px-3 py-3 sm:gap-3 xl:px-6">
        <Button
          variant="secondary"
          size="icon"
          className="text-gray-500 lg:size-11 dark:text-gray-400"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          {openMobile ? (
            <XIcon className="size-6" />
          ) : (
            <MenuTwoIcon className="size-auto! rtl:-scale-x-100" />
          )}
        </Button>

        {showCabangPicker && cabangOptions.length > 0 && (
          <label className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-xs md:flex-none">
            <span className="sr-only">Cabang aktif</span>
            <select
              className="min-h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-transparent px-2 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
              value={user.cabangId}
              onChange={(e) => onCabangChange(e.target.value)}
            >
              {cabangOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {!showCabangPicker && (
          <span className="hidden min-w-0 flex-1 truncate text-sm text-gray-500 md:block dark:text-gray-400">
            {user.cabangName ?? "Cabang"} ·{" "}
            {user.role === "super_admin"
              ? "Super admin"
              : user.role === "admin"
                ? "Admin usaha"
                : "Kasir"}
          </span>
        )}

        <div className="ms-auto flex items-center gap-2">
          {!isPlatformUser && assistant.enabled && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => assistant.setOpen(true)}
            >
              <span aria-hidden>✦</span>
              <span className="hidden sm:inline">{a.assistantTopBarLabel}</span>
            </Button>
          )}
          {!isPlatformUser && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="relative"
                aria-label="Notifikasi"
                onClick={() => setNotifOpen(true)}
              >
                <span className="text-sm">🔔</span>
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-red-600 px-1 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Button>
              <NotificationsModal
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
              />
            </>
          )}
          <ThemeToggle />
          <div className="relative" ref={wrapRef}>
            <button
              type="button"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-white/5"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-medium text-brand-500",
                  "dark:bg-brand-500/12 dark:text-brand-400",
                )}
              >
                {user.nama.charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[10rem] truncate text-sm font-medium text-gray-800 sm:block dark:text-white/90">
                {user.nama}
              </span>
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-1 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfile();
                  }}
                >
                  {p.menuAccountInfo}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                >
                  {p.menuLogout}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}