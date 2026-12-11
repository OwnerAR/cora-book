import type { ReactNode } from "react";
import { cardPanel } from "@/lib/uiClasses";

type AdminListStackProps = {
  children: ReactNode;
  className?: string;
};

export function AdminListStack({ children, className = "" }: AdminListStackProps) {
  return <ul className={`mt-8 space-y-3 ${className}`.trim()}>{children}</ul>;
}

export function AdminListEmpty({ children }: { children: ReactNode }) {
  return (
    <li className={`${cardPanel} px-4 py-8 text-center text-sm text-muted`}>
      {children}
    </li>
  );
}