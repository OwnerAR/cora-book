"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRupiah } from "@/lib/api";
import { copy } from "@/lib/copy";
import type { BillingInvoice } from "@/lib/types";

const b = copy.billingPage;

function invoiceStatusLabel(status: string): string {
  const lower = status.toLowerCase();
  if (lower === "paid" || lower === "settlement") return b.statusPaid;
  if (lower === "pending") return b.statusPending;
  if (lower === "expire" || lower === "expired") return b.statusExpired;
  return status;
}

function invoiceDate(inv: BillingInvoice): string {
  const raw = inv.paidAt || inv.createdAt;
  return new Date(raw).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function QoraBillingInvoicesTable({
  invoices,
}: {
  invoices: BillingInvoice[];
}) {
  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-4 pb-3 sm:px-6 dark:border-gray-800 dark:bg-white/3">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          {b.invoicesTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {b.invoicesSubtitle}
        </p>
      </div>
      <div className="-mx-4 overflow-x-auto sm:-mx-6">
        <Table>
          <TableHeader className="border-y border-gray-100 dark:border-gray-800">
            <TableRow>
              <TableCell
                isHeader
                className="py-3 ps-4 text-start text-xs font-medium text-gray-500 sm:ps-6 dark:text-gray-400"
              >
                {b.colDate}
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {b.colPlan}
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {b.colAmount}
              </TableCell>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {b.colStatus}
              </TableCell>
              <TableCell
                isHeader
                className="py-3 pe-4 text-start text-xs font-medium text-gray-500 sm:pe-6 dark:text-gray-400"
              >
                {b.colReference}
              </TableCell>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {invoices.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  {b.emptyInvoices}
                </TableCell>
              </TableRow>
            )}
            {invoices.map((inv) => (
              <TableRow key={inv.id}>
                <TableCell className="whitespace-nowrap py-3 ps-4 text-sm text-gray-800 sm:ps-6 dark:text-white/90">
                  {invoiceDate(inv)}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                  {inv.planCode}
                </TableCell>
                <TableCell className="py-3 text-sm font-medium text-gray-800 dark:text-white/90">
                  {formatRupiah(inv.amountIdr)}
                </TableCell>
                <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                  {invoiceStatusLabel(inv.status)}
                </TableCell>
                <TableCell className="max-w-[12rem] truncate py-3 pe-4 font-mono text-xs text-gray-500 sm:pe-6 dark:text-gray-400">
                  {inv.midtransOrderId || "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}