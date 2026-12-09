"use client";

import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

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
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="form-modal-form"
            className="flex-1"
            loading={submitting}
            loadingLabel="Menyimpan…"
          >
            {submitLabel}
          </Button>
        </div>
      }
    >
      <form id="form-modal-form" onSubmit={onSubmit} className="flex flex-col gap-3">
        {children}
      </form>
    </Modal>
  );
}