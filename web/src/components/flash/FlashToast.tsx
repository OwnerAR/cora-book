"use client";

import type { FlashItem, FlashVariant } from "@/components/flash/FlashProvider";

const variants: Record<FlashVariant, string> = {
  error:
    "border-red-200 bg-red-50 text-red-800 shadow-md dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200",
  success: "border-success-border bg-success-muted text-success shadow-md",
};

type FlashToastViewportProps = {
  items: FlashItem[];
  onDismiss: (id: string) => void;
};

export function FlashToastViewport({ items, onDismiss }: FlashToastViewportProps) {
  if (items.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed top-4 left-1/2 z-[100] flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-4"
      aria-live="polite"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.variant === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex items-start justify-between gap-2 rounded-lg border px-4 py-3 text-sm ${variants[item.variant]}`}
        >
          <span className="min-w-0 flex-1">{item.message}</span>
          <button
            type="button"
            className="shrink-0 rounded px-1 text-xs font-medium opacity-70 hover:opacity-100"
            onClick={() => onDismiss(item.id)}
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}