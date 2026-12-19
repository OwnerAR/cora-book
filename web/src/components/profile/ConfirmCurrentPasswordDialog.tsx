"use client";

import { useState } from "react";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { copy } from "@/lib/copy";

const p = copy.profile;

type ConfirmCurrentPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: (currentPassword: string) => void | Promise<void>;
};

export function ConfirmCurrentPasswordDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Simpan",
  loading = false,
  onConfirm,
}: ConfirmCurrentPasswordDialogProps) {
  const [password, setPassword] = useState("");

  function handleOpenChange(next: boolean) {
    if (!next) setPassword("");
    onOpenChange(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await onConfirm(password);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </DialogHeader>
          <div className="py-4">
            <Field
              label="Password saat ini"
              htmlFor="confirm-current-password"
              hint={p.currentPasswordHint}
            >
              <input
                id="confirm-current-password"
                type="password"
                required
                autoComplete="current-password"
                className={inputClassName()}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={loading}>
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}