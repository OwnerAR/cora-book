"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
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
  onLogout: () => void;
};

export function ProfileModal({
  open,
  user,
  onClose,
  onUserUpdated,
  onLogout,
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
      <p className="text-sm text-zinc-600 mb-4">{p.subtitle}</p>

      <dl className="mb-4 rounded-lg bg-zinc-50 px-3 py-2 text-sm">
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-zinc-500">Nama</dt>
          <dd className="font-medium text-zinc-900">{user.nama}</dd>
        </div>
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-zinc-500">Cabang</dt>
          <dd>{user.cabangName ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-2 py-1">
          <dt className="text-zinc-500">Peran</dt>
          <dd>{user.role === "admin" ? "Admin" : "Kasir"}</dd>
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

      <form onSubmit={saveEmail} className="mb-6 flex flex-col gap-3 border-b border-zinc-200 pb-6">
        <h3 className="text-sm font-semibold text-zinc-800">Ubah email login</h3>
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
        <button
          type="submit"
          disabled={emailSaving}
          className="min-h-11 rounded-lg bg-zinc-900 py-2 text-sm text-white disabled:opacity-60"
        >
          {emailSaving ? "Menyimpan…" : p.saveEmail}
        </button>
      </form>

      <form onSubmit={savePassword} className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-zinc-800">Ubah password</h3>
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
        <button
          type="submit"
          disabled={passSaving}
          className="min-h-11 rounded-lg bg-zinc-900 py-2 text-sm text-white disabled:opacity-60"
        >
          {passSaving ? "Menyimpan…" : p.savePassword}
        </button>
      </form>

      <button
        type="button"
        onClick={onLogout}
        className="mt-6 min-h-11 w-full rounded-lg border border-red-200 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        {p.logout}
      </button>
    </Modal>
  );
}