"use client";

import type { ReactNode } from "react";
import { FirebaseAnalytics } from "@/components/FirebaseAnalytics";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      <FirebaseAnalytics />
      {children}
    </>
  );
}