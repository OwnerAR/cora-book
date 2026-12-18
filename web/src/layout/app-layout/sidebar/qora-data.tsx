"use client";

import {
  adminNav,
  operatorNav,
  platformNav,
} from "@/lib/nav";
import type { User } from "@/lib/types";
import type { MenuType, NavItem } from "./types";
import { tailadminDemoNav } from "./tailadmin-demo-data";
import { showTailAdminDemos } from "@/lib/tailadmin-demo";

function mapNav(
  items: typeof operatorNav,
): NavItem[] {
  return items.map((item) => ({
    key: item.href === "/" ? "home" : item.href.replace(/\//g, "_").replace(/^_/, ""),
    label: item.label,
    path: item.href,
    icon: <item.icon className="h-5 w-5 shrink-0" />,
  }));
}

export function buildQoraMenuSections(
  user: User,
): { type: MenuType; label: string; items: NavItem[] }[] {
  const sections: { type: MenuType; label: string; items: NavItem[] }[] = [];

  if (user.role === "super_admin") {
    sections.push({
      type: "main",
      label: "Platform",
      items: mapNav(platformNav),
    });
  } else {
    sections.push({
      type: "main",
      label: "Menu",
      items: mapNav(operatorNav),
    });
    if (user.role === "admin") {
      sections.push({
        type: "support",
        label: "Admin",
        items: mapNav(adminNav),
      });
    }
  }

  if (showTailAdminDemos() || user.role === "super_admin") {
    sections.push({
      type: "others",
      label: "UI Kit (demo)",
      items: tailadminDemoNav,
    });
  }

  return sections;
}