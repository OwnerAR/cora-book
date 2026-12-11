import type { ReactNode } from "react";
import { PageContainer } from "@/components/layout/PageContainer";

type AppPageProps = {
  children: ReactNode;
  width?: "default" | "wide";
  className?: string;
};

/** Wrapper halaman dalam shell admin (operator & admin). */
export function AppPage({
  children,
  width = "wide",
  className,
}: AppPageProps) {
  return (
    <PageContainer width={width} className={className}>
      {children}
    </PageContainer>
  );
}