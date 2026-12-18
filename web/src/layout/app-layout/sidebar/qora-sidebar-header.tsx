"use client";

import { BrandLogo } from "@/components/BrandLogo";
import { BrandMark } from "@/components/BrandMark";
import { SidebarHeader } from "@/components/ui/sidebar";
import Link from "next/link";
import { cn } from "@/utils";

export default function QoraSidebarHeader({
  showContent,
}: {
  showContent: boolean;
}) {
  return (
    <SidebarHeader className="px-5 pt-5 pb-6">
      <Link
        href="/"
        className={cn(
          "flex min-w-0 items-center",
          !showContent ? "justify-center" : "justify-start",
        )}
      >
        {showContent ? (
          <BrandLogo className="h-9 max-h-9 w-full max-w-[11rem]" align="start" />
        ) : (
          <BrandMark />
        )}
      </Link>
      {showContent && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Pembukuan konter
        </p>
      )}
    </SidebarHeader>
  );
}