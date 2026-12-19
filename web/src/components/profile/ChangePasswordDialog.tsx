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

type ChangePasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  onConfirm: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => void | Promise<void>;
};

export function ChangePasswordDialog({
  open,
  onOpenChange,
  loading = false,
  onConfirm,
}: ChangePasswordDialogProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setCurrentPassword("");
      setNewPassword("");
      setNewPassword2("");
      setError(null);
    }
    onOpenChange(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== newPassword2) {
      setError(p.passwordMismatch);
      return;
    }
    await onConfirm({ currentPassword, newPassword });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{p.changePasswordTitle}</DialogTitle>
            <DialogDescription>{p.currentPasswordHint}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-4">
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            <Field label={p.newPasswordLabel} htmlFor="ch-new-pass">
              <input
                id="ch-new-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClassName()}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Field>
            <Field label={p.newPasswordConfirm} htmlFor="ch-new-pass2">
              <input
                id="ch-new-pass2"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClassName()}
                value={newPassword2}
                onChange={(e) => setNewPassword2(e.target.value)}
              />
            </Field>
            <Field label="Password saat ini" htmlFor="ch-current-pass">
              <input
                id="ch-current-pass"
                type="password"
                required
                autoComplete="current-password"
                className={inputClassName()}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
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
              {p.savePassword}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}