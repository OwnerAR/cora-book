import GridShape from "@/components/common/grid-shape";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative z-1 min-h-screen bg-white dark:bg-gray-900">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {children}
        <AuthBrandPanel />
      </div>
      <div className="fixed inset-e-6 bottom-6 z-50 hidden sm:block">
        <ThemeToggle />
      </div>
    </div>
  );
}

function AuthBrandPanel() {
  return (
    <div className="relative hidden min-h-screen w-full flex-col items-center justify-center bg-brand-950 lg:flex lg:w-1/2 dark:bg-white/5">
      <GridShape />
      <div className="relative z-1 flex max-w-xs flex-col items-center px-4">
        <Link href="/login" className="mb-4 block w-full max-w-[12rem]">
          <BrandLogo className="h-10 w-full" align="center" />
        </Link>
        <p className="text-center text-sm text-gray-400 dark:text-white/60">
          Pembukuan konter pulsa — Qora Book
        </p>
      </div>
    </div>
  );
}