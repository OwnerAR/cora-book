"use client";

import type { FormEvent, ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { btnPrimaryFlex } from "@/lib/uiClasses";

type FormModalProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  submitLabel?: string;
  submitting?: boolean;
  children: ReactNode;
};

export function FormModal({
  open,
  title,
  description,
  onClose,
  onSubmit,
  submitLabel = "Simpan",
  submitting = false,
  children,
}: FormModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 flex-1 rounded-lg border border-zinc-300 py-2 text-sm"
          >
            Batal
          </button>
          <button
            type="submit"
            form="form-modal-form"
            disabled={submitting}
            className={btnPrimaryFlex}
          >
            {submitting ? "Menyimpan…" : submitLabel}
          </button>
        </div>
      }
    >
      <form id="form-modal-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        {children}
      </form>
    </Modal>
  );
}