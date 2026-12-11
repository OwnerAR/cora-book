import type { ReactNode } from "react";

const widthClass = {
  /** Form operator (Catat) — cukup lebar tanpa memenuhi seluruh layar */
  default: "max-w-5xl",
  /** Daftar admin, tabel, multi-kolom */
  wide: "max-w-6xl",
} as const;

type PageContainerProps = {
  children: ReactNode;
  width?: keyof typeof widthClass;
  className?: string;
};

export function PageContainer({
  children,
  width = "default",
  className = "",
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 py-8 ${widthClass[width]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}