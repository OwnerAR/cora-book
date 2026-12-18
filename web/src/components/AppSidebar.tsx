"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useSidebar } from "@/components/layout/SidebarProvider";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  adminNav,
  isNavActive,
  operatorNav,
  platformNav,
  type NavItem,
} from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

type AppSidebarProps = {
  user: User;
};

export function AppSidebar({ user }: AppSidebarProps) {
  const pathname = usePathname();
  const { collapsed, mobileOpen, setMobileOpen, isMobile } = useSidebar();

  const panel = (
    <SidebarPanel
      user={user}
      pathname={pathname}
      collapsed={!isMobile && collapsed}
      onNavigate={() => setMobileOpen(false)}
    />
  );

  if (isMobile) {
    return (
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0">
          {panel}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      className={cn(
        "hidden h-screen shrink-0 transition-[width] duration-200 ease-out md:block",
        collapsed ? "w-[4.5rem]" : "w-56",
      )}
    >
      {panel}
    </div>
  );
}

function SidebarPanel({
  user,
  pathname,
  collapsed,
  onNavigate,
}: {
  user: User;
  pathname: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-border bg-surface">
      <div
        className={cn(
          "overflow-visible border-b border-border py-4",
          collapsed ? "px-2 text-center" : "px-4",
        )}
      >
        {collapsed ? (
          <div className="flex min-w-0 max-w-full justify-center">
            <BrandLogo className="h-9 w-9 shrink-0" showWordmark={false} />
          </div>
        ) : (
          <div className="flex min-w-0 max-w-full justify-start">
            <BrandLogo
              className="h-9 max-h-9 w-full max-w-[11rem]"
              showWordmark
              align="start"
            />
          </div>
        )}
        {!collapsed && (
          <p className="mt-1 text-xs text-muted">Pembukuan konter</p>
        )}
      </div>
      <nav
        className={cn(
          "flex-1 overflow-y-auto py-3 text-sm",
          collapsed ? "px-1.5" : "px-2",
        )}
      >
        {user.role === "super_admin" ? (
          <NavSection
            items={platformNav}
            pathname={pathname}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ) : (
          <NavSection
            items={operatorNav}
            pathname={pathname}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        )}
        {user.role === "admin" && (
          <div className={cn("mt-4", collapsed && "mt-2")}>
            {!collapsed && (
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted">
                Admin
              </p>
            )}
            <NavSection
              items={adminNav}
              pathname={pathname}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          </div>
        )}
      </nav>
    </aside>
  );
}

function NavSection({
  items,
  pathname,
  collapsed,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const { unreadCount } = useRealtime();

  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        const showUnread = item.href === "/notifikasi" && unreadCount > 0;
        const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              title={
                collapsed
                  ? showUnread
                    ? `${item.label} (${unreadCount} belum dibaca)`
                    : item.label
                  : undefined
              }
              onClick={onNavigate}
              className={cn(
                "relative flex items-center rounded-lg py-2.5 transition-colors",
                collapsed ? "justify-center px-2" : "gap-3 px-3",
                active
                  ? "bg-brand-subtle font-medium text-brand"
                  : "text-foreground hover:bg-hover",
              )}
            >
              <span className="relative shrink-0">
                <Icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    active ? "text-brand" : "text-muted",
                  )}
                />
                {collapsed && showUnread && (
                  <span
                    className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-surface"
                    aria-label={`${unreadCount} notifikasi belum dibaca`}
                  />
                )}
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && showUnread && (
                <span
                  className={cn(
                    "ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white",
                    active && "ring-1 ring-brand-subtle-border",
                  )}
                  aria-label={`${unreadCount} notifikasi belum dibaca`}
                >
                  {badgeLabel}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}