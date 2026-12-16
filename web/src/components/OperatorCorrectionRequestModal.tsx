"use client";

import { useState, type FormEvent } from "react";
import { useFlash } from "@/components/flash/FlashProvider";
import { Field, inputClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import {
  formatRupiah,
  productTypeLabel,
  requestTransactionCorrection,
} from "@/lib/api";
import { copy } from "@/lib/copy";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import { formatBalanceImpact } from "@/lib/transactionCorrection";
import type { ProductType, Transaction } from "@/lib/types";

type RequestFormProps = {
  target: Transaction;
  requestType: "void" | "refund";
  productTypes: ProductType[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
};

function OperatorCorrectionRequestFormModal({
  target,
  requestType,
  productTypes,
  onClose,
  onSuccess,
}: RequestFormProps) {
  const flash = useFlash();
  const a = copy.admin;
  const tp = copy.transactionsPage;
  const isRefund = requestType === "refund";
  const [amount, setAmount] = useState(() =>
    isRefund ? String(transactionBalanceTotal(target)) : "",
  );
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      flash.showError("Alasan wajib diisi");
      return;
    }
    setSubmitting(true);
    try {
      await requestTransactionCorrection(target.id, {
        type: requestType,
        reason: trimmedReason,
        amount: isRefund && amount.trim() ? amount.trim() : undefined,
      });
      flash.showSuccess(isRefund ? tp.requestSentRefund : tp.requestSentVoid);
      onClose();
      await onSuccess();
    } catch (err) {
      flash.showError(
        err instanceof Error ? err.message : "Gagal mengirim permintaan",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      open
      title={isRefund ? tp.requestRefundTitle : tp.requestVoidTitle}
      description={isRefund ? tp.requestRefundHint : tp.requestVoidHint}
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel={isRefund ? tp.requestRefundButton : tp.requestVoidButton}
      submitting={submitting}
    >
      <div className="mb-3 space-y-1 text-sm text-muted">
        <p>
          {productTypeLabel(target.productType, productTypes)} —{" "}
          {target.balanceSourceName}
        </p>
        <p>
          {isRefund ? (
            <>
              Uang masuk: {formatRupiah(target.amount)} ·{" "}
              {a.laporanBalanceImpact}: {formatBalanceImpact(target)}
            </>
          ) : (
            <>
              {a.laporanBalanceImpact}: {formatBalanceImpact(target)}
              {target.saleGroupId && (
                <span className="block text-xs text-amber-800 dark:text-amber-300">
                  {a.laporanGroupVoidHint}
                </span>
              )}
            </>
          )}
        </p>
      </div>
      {isRefund && (
        <Field
          label="Nominal refund (Rp)"
          htmlFor="req-refund-amount"
          hint={tp.requestRefundAmountHint}
        >
          <input
            id="req-refund-amount"
            type="text"
            inputMode="numeric"
            className={inputClassName()}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </Field>
      )}
      <Field
        label="Alasan"
        htmlFor="req-correction-reason"
        hint={tp.requestReasonHint}
      >
        <textarea
          id="req-correction-reason"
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

type OperatorCorrectionRequestModalProps = {
  target: Transaction | null;
  requestType: "void" | "refund" | null;
  productTypes: ProductType[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
};

export function OperatorCorrectionRequestModal({
  target,
  requestType,
  productTypes,
  onClose,
  onSuccess,
}: OperatorCorrectionRequestModalProps) {
  if (!target || !requestType) return null;
  return (
    <OperatorCorrectionRequestFormModal
      key={`${target.id}-${requestType}`}
      target={target}
      requestType={requestType}
      productTypes={productTypes}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
