import type { ReactNode } from "react";
import {
  tableBase,
  tableSection,
  tableSectionTitle,
} from "@/lib/tableClasses";

type TableSectionProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

/** Kartu tabel dengan judul di header panel — scroll horizontal di mobile. */
export function TableSection({
  title,
  children,
  className = "",
}: TableSectionProps) {
  return (
    <section className={`${tableSection} ${className}`.trim()}>
      <h2 className={tableSectionTitle}>{title}</h2>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

export function DataTable({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <table className={`${tableBase} ${className}`.trim()}>{children}</table>
  );
}