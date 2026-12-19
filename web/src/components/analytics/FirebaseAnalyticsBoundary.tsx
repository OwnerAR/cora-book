"use client";

import { Suspense } from "react";
import { FirebaseAnalytics } from "./FirebaseAnalytics";

export function FirebaseAnalyticsBoundary() {
  return (
    <Suspense fallback={null}>
      <FirebaseAnalytics />
    </Suspense>
  );
}