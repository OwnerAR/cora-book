"use client";

import type { ReactNode } from "react";
import { cn } from "@/utils";

export function QoraTransactionsShell({
  title,
  subtitle,
  liveBadge,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  liveBadge?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {subtitle}
            </p>
          )}
        </div>
        {liveBadge}
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {children}
      </div>
    </div>
  );
}