"use client";

import type { ReactNode } from "react";
import { FirebaseAnalyticsBoundary } from "@/components/analytics/FirebaseAnalyticsBoundary";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <FirebaseAnalyticsBoundary />
      {children}
    </ThemeProvider>
  );
}