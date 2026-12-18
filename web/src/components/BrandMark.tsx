import { cn } from "@/lib/utils";

/** Monogram untuk sidebar ciut & mobile — hindari logo panjang terpotong. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-bold tracking-tight text-primary-foreground",
        className,
      )}
      aria-hidden
    >
      QB
    </span>
  );
}