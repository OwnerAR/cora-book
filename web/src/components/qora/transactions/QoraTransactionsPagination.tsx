"use client";

import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { cn } from "@/utils";

const tp = copy.transactionsPage;

export function buildPageNumbers(
  current: number,
  total: number,
): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

export function QoraTransactionsPagination({
  startIndex,
  endIndex,
  total,
  page,
  totalPages,
  loading,
  onPageChange,
  className,
}: {
  startIndex: number;
  endIndex: number;
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const safeTotalPages = totalPages < 1 ? 1 : totalPages;
  const pageNumbers = buildPageNumbers(page, safeTotalPages);

  return (
    <div
      className={cn(
        "relative z-10 shrink-0 border-t border-gray-100 bg-white px-5 py-4 sm:px-6 dark:border-gray-800 dark:bg-white/3",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {total === 0
            ? "0 transaksi"
            : `Menampilkan ${startIndex}–${endIndex} dari ${total} transaksi`}
        </p>
        {safeTotalPages > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              {tp.paginationPrevious}
            </Button>
            {pageNumbers.map((p, idx) =>
              p === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-sm text-gray-400"
                >
                  …
                </span>
              ) : (
                <Button
                  key={p}
                  type="button"
                  variant={p === page ? "primary" : "secondary"}
                  size="sm"
                  disabled={loading}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </Button>
              ),
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || page >= safeTotalPages}
              onClick={() => onPageChange(page + 1)}
            >
              {tp.paginationNext}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}