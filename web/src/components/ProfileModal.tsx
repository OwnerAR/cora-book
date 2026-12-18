"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/qora-alert";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { copy } from "@/lib/copy";
import { patchMyProfile } from "@/lib/api";
import type { User } from "@/lib/types";

const p = copy.profile;

type ProfileModalProps = {
  open: boolean;
  user: User;
  onClose: () => void;
  onUserUpdated: (u: User) => void;
};

export function ProfileModal({
  open,
  user,
  onClose,
  onUserUpdated,
}: ProfileModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [emailCurrentPass, setEmailCurrentPass] = useState("");
  const [newEmail, setNewEmail] = useState(user.email);
  const [emailSaving, setEmailSaving] = useState(false);

  const [passCurrent, setPassCurrent] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const [passSaving, setPassSaving] = useState(false);

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newEmail.trim().toLowerCase() === user.email.toLowerCase()) {
      setError("Email sama dengan yang sekarang");
      return;
    }
    setEmailSaving(true);
    try {
      const u = await patchMyProfile({
        currentPassword: emailCurrentPass,
        email: newEmail.trim(),
      });
      onUserUpdated(u);
      setEmailCurrentPass("");
      setSuccess(p.successEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setEmailSaving(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPass !== newPass2) {
      setError(p.passwordMismatch);
      return;
    }
    setPassSaving(true);
    try {
      const u = await patchMyProfile({
        currentPassword: passCurrent,
        newPassword: newPass,
      });
      onUserUpdated(u);
      setPassCurrent("");
      setNewPass("");
      setNewPass2("");
      setSuccess(p.successPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setPassSaving(false);
    }
  }

  return (
    <Modal open={open} title={p.title} onClose={onClose}>
      <p className="text-sm text-muted mb-4">{p.subtitle}</p>

      <dl className="mb-4 rounded-lg bg-hover px-3 py-2 text-sm">
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-muted">Nama</dt>
          <dd className="font-medium text-foreground">{user.nama}</dd>
        </div>
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-muted">Cabang</dt>
          <dd>{user.cabangName ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-muted">Peran</dt>
          <dd>{user.role === "admin" ? "Admin usaha" : "Kasir"}</dd>
          {user.organizationSlug && (
            <>
              <dt className="text-muted">Kode usaha (login)</dt>
              <dd className="font-mono text-sm">{user.organizationSlug}</dd>
            </>
          )}
        </div>
      </dl>

      {error && (
        <div className="mb-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {success && (
        <div className="mb-3">
          <Alert variant="success">{success}</Alert>
        </div>
      )}

      <form onSubmit={saveEmail} className="mb-6 flex flex-col gap-3 border-b border-border pb-6">
        <h3 className="text-sm font-semibold text-foreground">Ubah email login</h3>
        <Field label={p.emailLabel} htmlFor="prof-email" hint={p.emailPlaceholder}>
          <input
            id="prof-email"
            type="email"
            required
            className={inputClassName()}
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
          />
        </Field>
        <Field
          label="Password saat ini"
          htmlFor="prof-email-pass"
          hint={p.currentPasswordHint}
        >
          <input
            id="prof-email-pass"
            type="password"
            required
            autoComplete="current-password"
            className={inputClassName()}
            value={emailCurrentPass}
            onChange={(e) => setEmailCurrentPass(e.target.value)}
          />
        </Field>
        <Button type="submit" fullWidth loading={emailSaving}>
          {p.saveEmail}
        </Button>
      </form>

      <form onSubmit={savePassword} className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">Ubah password</h3>
        <Field label={p.newPasswordLabel} htmlFor="prof-new-pass">
          <input
            id="prof-new-pass"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            className={inputClassName()}
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
          />
        </Field>
        <Field label={p.newPasswordConfirm} htmlFor="prof-new-pass2">
          <input
            id="prof-new-pass2"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={inputClassName()}
            value={newPass2}
            onChange={(e) => setNewPass2(e.target.value)}
          />
        </Field>
        <Field
          label="Password saat ini"
          htmlFor="prof-pass-current"
          hint={p.currentPasswordHint}
        >
          <input
            id="prof-pass-current"
            type="password"
            required
            autoComplete="current-password"
            className={inputClassName()}
            value={passCurrent}
            onChange={(e) => setPassCurrent(e.target.value)}
          />
        </Field>
        <Button type="submit" fullWidth loading={passSaving}>
          {p.savePassword}
        </Button>
      </form>
    </Modal>
  );
}