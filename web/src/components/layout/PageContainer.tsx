import type { ReactNode } from "react";

const widthClass = {
  /** Form operator (Catat) — lebar nyaman, naik bertahap di layar besar */
  default:
    "max-w-full sm:max-w-xl md:max-w-2xl lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl",
  /** Daftar admin, tabel, multi-kolom */
  wide: "max-w-full lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[min(100%,92rem)]",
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
      className={`mx-auto min-w-0 w-full px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 ${widthClass[width]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}