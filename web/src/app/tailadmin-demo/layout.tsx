"use client";

import { getMe } from "@/lib/api";
import { showTailAdminDemos } from "@/lib/tailadmin-demo";
import { notFound } from "next/navigation";
import { useEffect, useState } from "react";

export default function TailAdminDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [allowed, setAllowed] = useState<boolean | null>(
    showTailAdminDemos() ? true : null,
  );

  useEffect(() => {
    if (showTailAdminDemos()) return;
    getMe()
      .then((u) => {
        if (u.role !== "super_admin") notFound();
        setAllowed(true);
      })
      .catch(() => notFound());
  }, []);

  if (allowed === null) {
    return (
      <p className="py-8 text-center text-gray-500">Memuat demo…</p>
    );
  }

  return <>{children}</>;
}