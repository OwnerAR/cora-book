"use client";

import { AppFooter } from "@/components/AppFooter";
import QoraAppHeader from "@/layout/app-layout/header/qora-header";
import QoraAppSidebar from "@/layout/app-layout/sidebar/qora-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { Branch, User } from "@/lib/types";

type QoraAdminLayoutProps = {
  user: User;
  cabangOptions: Branch[];
  onCabangChange: (cabangId: string) => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  mainKey?: number;
  children: React.ReactNode;
};

export function QoraAdminLayout({
  user,
  cabangOptions,
  onCabangChange,
  onOpenProfile,
  onLogout,
  mainKey,
  children,
}: QoraAdminLayoutProps) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <QoraAppSidebar user={user} />
        <SidebarInset className="flex min-w-0 flex-1 flex-col">
          <QoraAppHeader
            user={user}
            cabangOptions={cabangOptions}
            onCabangChange={onCabangChange}
            onOpenProfile={onOpenProfile}
            onLogout={onLogout}
          />
          <main
            key={mainKey}
            className="custom-scrollbar min-w-0 flex-1 overflow-y-auto bg-gray-50 p-4 md:p-6 dark:bg-gray-900"
          >
            {children}
          </main>
          <AppFooter />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}