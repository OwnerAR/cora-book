import type { ReactNode } from "react";

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-hover px-4 py-8 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {children && (
        <p className="mt-2 text-sm text-muted leading-relaxed">{children}</p>
      )}
    </div>
  );
}