"use client";

import { Button } from "@/components/ui/Button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatRupiah,
  productTypeLabel,
} from "@/lib/api";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import type { ProductType, Transaction } from "@/lib/types";

type QoraTransactionsTableProps = {
  transactions: Transaction[];
  productTypes: ProductType[];
  loading: boolean;
  onOpenDetail: (t: Transaction) => void;
};

export function QoraTransactionsTable({
  transactions,
  productTypes,
  loading,
  onOpenDetail,
}: QoraTransactionsTableProps) {
  return (
    <ScrollArea className="min-h-0 max-h-[min(70vh,42rem)] shrink-0">
      <div className="custom-scrollbar min-w-full overflow-x-auto">
        <Table>
          <TableHeader className="border-y border-gray-100 dark:border-gray-800">
            <TableRow>
              <TableCell
                isHeader
                className="py-3 ps-4 text-start text-xs font-medium text-gray-500 sm:ps-6 dark:text-gray-400"
              >
                Waktu
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                ID transaksi
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Sumber
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Jenis
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Arah
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Jumlah
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Status
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Catatan
              </TableCell>
              <TableCell
                isHeader
                className="py-3 pe-4 text-start text-xs font-medium text-gray-500 sm:pe-6 dark:text-gray-400"
              >
                Aksi
              </TableCell>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {transactions.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  {loading
                    ? "Memuat transaksi…"
                    : "Belum ada transaksi pada filter ini."}
                </TableCell>
              </TableRow>
            )}
            {transactions.map((t) => {
              const groupCount = t.groupCount ?? 1;
              const isSplit =
                groupCount > 1 && (t.groupSources?.includes("→") ?? false);
              const displayAmount =
                t.groupTotalAmount ?? transactionBalanceTotal(t);
              return (
                <TableRow
                  key={t.id}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5"
                  onClick={() => onOpenDetail(t)}
                >
                  <TableCell className="whitespace-nowrap py-3 ps-4 text-sm text-gray-800 sm:ps-6 dark:text-white/90">
                    {new Date(t.createdAt).toLocaleString("id-ID")}
                  </TableCell>
                  <TableCell className="py-3 font-mono text-xs whitespace-nowrap text-gray-800 dark:text-white/90">
                    <span>{formatTransactionLabelFromTx(t)}</span>
                    {groupCount > 1 && (
                      <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-gray-500 dark:bg-white/10 dark:text-gray-400">
                        {groupCount} baris
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {t.groupSources || t.balanceSourceName}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {productTypeLabel(t.productType, productTypes)}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {t.direction === "in" ? "Masuk" : "Keluar"}
                    {isSplit && (
                      <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-white/10">
                        Split
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="py-3 text-sm font-medium text-gray-800 dark:text-white/90">
                    {formatRupiah(displayAmount)}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {(t.status ?? "active") === "voided" ? (
                      <span className="text-gray-400">Dibatalkan</span>
                    ) : (
                      "Aktif"
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs truncate py-3 text-sm text-gray-500 dark:text-gray-400">
                    {t.note}
                  </TableCell>
                  <TableCell
                    className="py-3 pe-4 sm:pe-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Detail transaksi ${formatTransactionLabelFromTx(t)}`}
                      onClick={() => onOpenDetail(t)}
                    >
                      Detail
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </ScrollArea>
  );
}