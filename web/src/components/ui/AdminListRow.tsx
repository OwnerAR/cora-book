import type { ReactNode } from "react";
import { cardPanel } from "@/lib/uiClasses";

type AdminListRowProps = {
  title: ReactNode;
  meta?: ReactNode;
  actions: ReactNode;
  onDoubleClick?: () => void;
};

/** Baris daftar admin: info kiri, aksi kanan (responsive). */
export function AdminListRow({
  title,
  meta,
  actions,
  onDoubleClick,
}: AdminListRowProps) {
  return (
    <li
      className={`${cardPanel} p-4${onDoubleClick ? " cursor-pointer" : ""}`}
      onDoubleClick={onDoubleClick}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{title}</p>
          {meta ? <div className="mt-0.5 text-sm text-muted">{meta}</div> : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      </div>
    </li>
  );
}