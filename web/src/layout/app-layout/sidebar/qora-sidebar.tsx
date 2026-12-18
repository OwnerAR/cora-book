"use client";

import {
  Sidebar,
  SidebarContent,
  useSidebar,
} from "@/components/ui/sidebar";
import { usePathname } from "@/i18n/navigation";
import type { User } from "@/lib/types";
import { useState } from "react";
import QoraSidebarHeader from "./qora-sidebar-header";
import SidebarNavGroup from "./sidebar-nav-group";
import { MenuType, NavItem } from "./types";
import { buildQoraMenuSections } from "./qora-data";

const findMatchingSubmenu = (
  path: string,
  sections: { type: MenuType; items: NavItem[] }[],
) => {
  for (const section of sections) {
    for (let index = 0; index < section.items.length; index++) {
      const nav = section.items[index];
      if (
        nav.subItems?.some(
          (subItem) =>
            path === subItem.path || path.startsWith(`${subItem.path}/`),
        )
      ) {
        return { type: section.type, index };
      }
    }
  }
  return null;
};

export default function QoraAppSidebar({ user }: { user: User }) {
  const { open, isMobile, isHovered } = useSidebar();
  const pathname = usePathname();
  const showContent = open || isHovered || isMobile;

  const menuSections = buildQoraMenuSections(user).map((s) => ({
    type: s.type,
    labelKey: s.label,
    items: s.items,
  }));

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: MenuType;
    index: number;
  } | null>(() => findMatchingSubmenu(pathname, menuSections));

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpenSubmenu(findMatchingSubmenu(pathname, menuSections));
  }

  const handleSubmenuToggle = (index: number, menuType: MenuType) => {
    setOpenSubmenu((prev) => {
      if (prev && prev.type === menuType && prev.index === index) return null;
      return { type: menuType, index };
    });
  };

  return (
    <Sidebar side="left" collapsible="icon">
      <QoraSidebarHeader showContent={showContent} />
      <SidebarContent className="custom-scrollbar overflow-y-auto px-5 duration-300 ease-linear">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            {menuSections.map((section) => (
              <SidebarNavGroup
                key={`${section.type}-${section.labelKey}`}
                labelKey={section.labelKey}
                menuType={section.type}
                items={section.items}
                openSubmenu={openSubmenu}
                showContent={showContent}
                pathname={pathname}
                onToggleSubmenu={handleSubmenuToggle}
              />
            ))}
          </div>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}