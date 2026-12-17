"use client";

import type { ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatRupiah, productTypeLabel, sourceMenuLabel } from "@/lib/api";
import { copy } from "@/lib/copy";
import { formatBalanceImpact } from "@/lib/transactionCorrection";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import type { ProductType, Transaction, TransactionSaleContext } from "@/lib/types";

type TransactionDetailModalProps = {
  transaction: Transaction | null;
  group: Transaction[];
  productTypes: ProductType[];
  saleContext?: TransactionSaleContext | null;
  onClose: () => void;
  footer?: ReactNode;
};

export function TransactionDetailModal({
  transaction,
  group,
  productTypes,
  saleContext,
  onClose,
  footer,
}: TransactionDetailModalProps) {
  const a = copy.admin;

  return (
    <Modal
      open={transaction !== null}
      title={a.laporanDetailTitle}
      description={group.length > 1 ? a.laporanGroupVoidHint : undefined}
      onClose={onClose}
      footer={footer}
    >
      {transaction && (
        <div className="space-y-4 text-sm">
          <dl className="grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-muted">ID transaksi</dt>
              <dd className="font-mono font-medium">
                {formatTransactionLabelFromTx(transaction)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Waktu</dt>
              <dd className="font-medium">
                {new Date(transaction.createdAt).toLocaleString("id-ID")}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Status</dt>
              <dd>
                {(transaction.status ?? "active") === "voided"
                  ? "Dibatalkan"
                  : "Aktif"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Sumber</dt>
              <dd>{transaction.balanceSourceName}</dd>
            </div>
            <div>
              <dt className="text-muted">Jenis</dt>
              <dd>{productTypeLabel(transaction.productType, productTypes)}</dd>
            </div>
            <div>
              <dt className="text-muted">Halaman / menu</dt>
              <dd>{sourceMenuLabel(transaction.sourceMenu)}</dd>
            </div>
            {saleContext?.itemName && (
              <>
                <div className="sm:col-span-2">
                  <dt className="text-muted">{a.laporanSaleItemLabel}</dt>
                  <dd className="font-medium">{saleContext.itemName}</dd>
                </div>
                {saleContext.profileName && (
                  <div className="sm:col-span-2">
                    <dt className="text-muted">{a.laporanSaleProfileLabel}</dt>
                    <dd>{saleContext.profileName}</dd>
                  </div>
                )}
                {saleContext.supplierName && (
                  <div>
                    <dt className="text-muted">{a.laporanSaleSupplierLabel}</dt>
                    <dd>{saleContext.supplierName}</dd>
                  </div>
                )}
                {(saleContext.qty ?? 0) > 0 && saleContext.kind !== "consignment_settle" && (
                  <div>
                    <dt className="text-muted">{a.laporanSaleQtyLabel}</dt>
                    <dd>
                      {saleContext.qty} {a.laporanSaleQtyUnit}
                    </dd>
                  </div>
                )}
                {saleContext.kind === "consignment_settle" && (
                  <div className="sm:col-span-2 text-xs text-muted">
                    {a.laporanSaleSettleHint}
                  </div>
                )}
              </>
            )}
            <div>
              <dt className="text-muted">Arah</dt>
              <dd>{transaction.direction === "in" ? "Masuk" : "Keluar"}</dd>
            </div>
            <div>
              <dt className="text-muted">Nominal</dt>
              <dd>{formatRupiah(transaction.amount)}</dd>
            </div>
            <div>
              <dt className="text-muted">{a.laporanBalanceImpact}</dt>
              <dd className="font-medium">
                {formatBalanceImpact(transaction)}
              </dd>
            </div>
            {parseFloat(transaction.fee || "0") > 0 && (
              <div>
                <dt className="text-muted">Komisi (baris)</dt>
                <dd>{formatRupiah(transaction.fee)}</dd>
              </div>
            )}
            {transaction.externalRef && (
              <div className="sm:col-span-2">
                <dt className="text-muted">ID PPOB / referensi eksternal</dt>
                <dd>{transaction.externalRef}</dd>
              </div>
            )}
            {transaction.note && (
              <div className="sm:col-span-2">
                <dt className="text-muted">Catatan</dt>
                <dd>{transaction.note}</dd>
              </div>
            )}
            {transaction.voidReason && (
              <div className="sm:col-span-2">
                <dt className="text-muted">Alasan pembatalan</dt>
                <dd>{transaction.voidReason}</dd>
              </div>
            )}
          </dl>
          {group.length > 1 && (
            <div>
              <h3 className="mb-2 font-semibold text-foreground">
                Baris dalam grup yang sama
              </h3>
              <ul className="space-y-2 rounded-lg border border-border bg-hover p-3">
                {group.map((g) => (
                  <li
                    key={g.id}
                    className={
                      g.id === transaction.id
                        ? "font-medium text-foreground"
                        : "text-foreground"
                    }
                  >
                    <span className="font-mono text-xs">
                      {formatTransactionLabelFromTx(g)}
                    </span>
                    {" · "}
                    {g.balanceSourceName} ·{" "}
                    {g.direction === "in" ? "Masuk" : "Keluar"} ·{" "}
                    {formatBalanceImpact(g)} ·{" "}
                    {productTypeLabel(g.productType, productTypes)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
