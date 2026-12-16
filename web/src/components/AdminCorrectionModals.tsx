"use client";

import { useState, type FormEvent } from "react";
import { useFlash } from "@/components/flash/FlashProvider";
import { Field, inputClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import {
  formatRupiah,
  productTypeLabel,
  refundAdminTransaction,
  voidAdminTransaction,
} from "@/lib/api";
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import { copy } from "@/lib/copy";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import { formatBalanceImpact } from "@/lib/transactionCorrection";
import type { BalanceSource, ProductType, Transaction } from "@/lib/types";

type VoidModalProps = {
  target: Transaction;
  productTypes: ProductType[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
};

function VoidTransactionFormModal({
  target,
  productTypes,
  onClose,
  onSuccess,
}: VoidModalProps) {
  const flash = useFlash();
  const a = copy.admin;
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await voidAdminTransaction(target.id, reason.trim());
      flash.showSuccess("Transaksi dibatalkan");
      onClose();
      await onSuccess();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal membatalkan");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      open
      title="Batalkan transaksi"
      description={a.laporanVoidHint}
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel="Batalkan transaksi"
      submitting={submitting}
    >
      <div className="mb-3 space-y-1 text-sm text-muted">
        <p>
          {productTypeLabel(target.productType, productTypes)} —{" "}
          {target.balanceSourceName}
        </p>
        <p>
          {a.laporanBalanceImpact}: {formatBalanceImpact(target)}
          {target.saleGroupId && (
            <span className="block text-xs text-amber-800 dark:text-amber-300">
              {a.laporanGroupVoidHint}
            </span>
          )}
        </p>
      </div>
      <Field label="Alasan" htmlFor="void-reason" hint={a.laporanVoidReasonHint}>
        <textarea
          id="void-reason"
          className={inputClassName()}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </Field>
    </FormModal>
  );
}

type RefundModalProps = {
  target: Transaction;
  balanceSources: Pick<BalanceSource, "id" | "name" | "kind" | "provider">[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
};

function RefundTransactionFormModal({
  target,
  balanceSources,
  onClose,
  onSuccess,
}: RefundModalProps) {
  const flash = useFlash();
  const a = copy.admin;
  const [amount, setAmount] = useState(() =>
    String(transactionBalanceTotal(target)),
  );
  const [sourceId, setSourceId] = useState(
    () => target.balanceSourceId || balanceSources[0]?.id || "",
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await refundAdminTransaction(target.id, {
        amount: amount.trim(),
        balanceSourceId: sourceId || target.balanceSourceId,
        note: note.trim() || undefined,
      });
      flash.showSuccess("Refund tercatat");
      onClose();
      await onSuccess();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal refund");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      open
      title="Refund ke pelanggan"
      description={a.laporanRefundHint}
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel="Catat refund"
      submitting={submitting}
    >
      <p className="mb-3 text-sm text-muted">
        Uang masuk: {formatRupiah(target.amount)} · {a.laporanBalanceImpact}:{" "}
        {formatBalanceImpact(target)}
      </p>
      <Field label="Nominal (Rp)" htmlFor="refund-amount">
        <input
          id="refund-amount"
          type="text"
          inputMode="numeric"
          className={inputClassName()}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </Field>
      <Field label="Potong dari akun" htmlFor="refund-source">
        <select
          id="refund-source"
          className={inputClassName()}
          value={sourceId}
          onChange={(e) => setSourceId(e.target.value)}
        >
          {balanceSources.map((s) => (
            <option key={s.id} value={s.id}>
              {balanceSourceOptionLabel(s)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Catatan" htmlFor="refund-note" hint="Opsional">
        <input
          id="refund-note"
          className={inputClassName()}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </FormModal>
  );
}

type AdminCorrectionModalsProps = {
  voidTarget: Transaction | null;
  onCloseVoid: () => void;
  refundTarget: Transaction | null;
  onCloseRefund: () => void;
  productTypes: ProductType[];
  balanceSources: Pick<BalanceSource, "id" | "name" | "kind" | "provider">[];
  onSuccess: () => Promise<void>;
};

export function AdminCorrectionModals({
  voidTarget,
  onCloseVoid,
  refundTarget,
  onCloseRefund,
  productTypes,
  balanceSources,
  onSuccess,
}: AdminCorrectionModalsProps) {
  return (
    <>
      {voidTarget && (
        <VoidTransactionFormModal
          key={voidTarget.id}
          target={voidTarget}
          productTypes={productTypes}
          onClose={onCloseVoid}
          onSuccess={onSuccess}
        />
      )}
      {refundTarget && (
        <RefundTransactionFormModal
          key={refundTarget.id}
          target={refundTarget}
          balanceSources={balanceSources}
          onClose={onCloseRefund}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
