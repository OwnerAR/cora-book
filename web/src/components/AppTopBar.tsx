"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { QoraNotificationBell } from "@/components/notifications/QoraNotificationBell";
import { useSidebar } from "@/components/layout/SidebarProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useAssistant } from "@/components/assistant/AssistantProvider";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import type { Branch, User } from "@/lib/types";

const p = copy.profile;

type AppTopBarProps = {
  user: User;
  cabangOptions: Branch[];
  onCabangChange: (cabangId: string) => void;
  onLogout: () => void;
};

export function AppTopBar({
  user,
  cabangOptions,
  onCabangChange,
  onLogout,
}: AppTopBarProps) {
  const router = useRouter();
  const { toggleSidebar, isMobile, collapsed } = useSidebar();
  const assistant = useAssistant();
  const a = copy.admin;
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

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

  const isPlatformUser = user.role === "super_admin";
  const showCabangPicker =
    !isPlatformUser && (user.role === "admin" || cabangOptions.length > 1);

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-3 sm:gap-3">
      <Button
        type="button"
        variant="secondary"
        size="icon"
        aria-label={isMobile ? "Buka menu" : collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
        onClick={toggleSidebar}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </Button>
      <BrandLogo className="h-9 w-9 shrink-0 md:hidden" showWordmark={false} />
      {showCabangPicker && cabangOptions.length > 0 && (
        <label className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-xs md:flex-none">
          <span className="sr-only">Cabang aktif</span>
          <select
            className="min-h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-2 text-sm text-foreground"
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
        <span className="hidden min-w-0 flex-1 truncate text-sm text-muted md:block">
          {user.cabangName ?? "Cabang"} ·{" "}
          {user.role === "super_admin"
            ? "Super admin"
            : user.role === "admin"
              ? "Admin usaha"
              : "Kasir"}
        </span>
      )}
      <div className="ml-auto flex items-center gap-2">
        {!isPlatformUser && assistant.enabled && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="min-h-9 gap-1.5 px-2.5"
            onClick={() => assistant.setOpen(true)}
          >
            <span aria-hidden>✦</span>
            <span className="hidden sm:inline">{a.assistantTopBarLabel}</span>
          </Button>
        )}
        {!isPlatformUser && <QoraNotificationBell />}
        <ThemeToggle />
        <div className="relative" ref={wrapRef}>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-hover"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm font-medium text-brand">
            {user.nama.charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-[10rem] truncate text-sm font-medium text-foreground sm:block">
            {user.nama}
          </span>
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-1 w-48 rounded-lg border border-border bg-surface py-1 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              className="block w-full px-4 py-2.5 text-left text-sm text-foreground hover:bg-hover"
              onClick={() => {
                setMenuOpen(false);
                router.push("/profil");
              }}
            >
              {p.menuAccountInfo}
            </button>
            <button
              type="button"
              role="menuitem"
              className="block w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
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
    </header>
  );
}