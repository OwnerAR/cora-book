import type { ReactNode } from "react";

const widthClass = {
  default: "max-w-3xl",
  wide: "max-w-4xl",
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