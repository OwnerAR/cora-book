"use client";

import TableThreeCardFooter from "@/components/main/tables/basic-tables/table-three/card-footer";
import { cn } from "@/utils";

export function QoraTransactionsPagination({
  startIndex,
  endIndex,
  total,
  page,
  totalPages,
  loading,
  onPageChange,
}: {
  startIndex: number;
  endIndex: number;
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}) {
  if (totalPages < 1) totalPages = 1;

  return (
    <div
      className={cn(
        "border-t border-gray-100 dark:border-gray-800",
        loading && "pointer-events-none opacity-60",
      )}
    >
      <p className="px-5 pt-3 text-sm text-gray-500 sm:px-6 dark:text-gray-400">
        {total === 0
          ? "0 transaksi"
          : `Menampilkan ${startIndex}–${endIndex} dari ${total} transaksi`}
      </p>
      {totalPages > 1 && (
        <TableThreeCardFooter
          currentPage={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}