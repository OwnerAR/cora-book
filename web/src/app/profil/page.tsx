"use client";

import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { ChangePasswordDialog } from "@/components/profile/ChangePasswordDialog";
import { ConfirmCurrentPasswordDialog } from "@/components/profile/ConfirmCurrentPasswordDialog";
import { useFlash } from "@/components/flash/FlashProvider";
import { useSessionUser } from "@/components/session/SessionUserContext";
import { copy } from "@/lib/copy";
import { patchMyProfile } from "@/lib/api";

const p = copy.profile;

function ProfilContent() {
  const flash = useFlash();
  const { user, setUser } = useSessionUser();
  const [newEmail, setNewEmail] = useState(user.email);
  const [emailConfirmOpen, setEmailConfirmOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const emailDirty =
    newEmail.trim().toLowerCase() !== user.email.toLowerCase();

  function requestSaveEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!emailDirty) {
      flash.showError("Email sama dengan yang sekarang");
      return;
    }
    setEmailConfirmOpen(true);
  }

  async function confirmSaveEmail(currentPassword: string) {
    setSaving(true);
    try {
      const u = await patchMyProfile({
        currentPassword,
        email: newEmail.trim(),
      });
      setUser(u);
      setNewEmail(u.email);
      setEmailConfirmOpen(false);
      flash.showSuccess(p.successEmail);
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function confirmChangePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }) {
    setSaving(true);
    try {
      const u = await patchMyProfile({
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      });
      setUser(u);
      setPasswordOpen(false);
      flash.showSuccess(p.successPassword);
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppPage>
      <PageHeader title={p.title} subtitle={p.pageSubtitle} />

      <dl className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
        <div className="flex justify-between gap-2 border-b border-border py-2">
          <dt className="text-muted">Nama</dt>
          <dd className="font-medium">{user.nama}</dd>
        </div>
        <div className="flex justify-between gap-2 border-b border-border py-2">
          <dt className="text-muted">Cabang</dt>
          <dd>{user.cabangName ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-2 border-b border-border py-2">
          <dt className="text-muted">Peran</dt>
          <dd>{user.role === "admin" ? "Admin usaha" : "Kasir"}</dd>
        </div>
        {user.organizationSlug && (
          <div className="flex justify-between gap-2 py-2">
            <dt className="text-muted">Kode usaha (login)</dt>
            <dd className="font-mono text-sm">{user.organizationSlug}</dd>
          </div>
        )}
      </dl>

      <form
        onSubmit={requestSaveEmail}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
      >
        <h2 className="text-sm font-semibold">Email login</h2>
        <Field label={p.emailLabel} htmlFor="prof-email">
          <input
            id="prof-email"
            type="email"
            required
            className={inputClassName()}
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={!emailDirty} loading={saving}>
          {p.saveEmail}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold">Password</h2>
        <p className="mt-1 text-sm text-muted">{p.currentPasswordHint}</p>
        <Button
          type="button"
          className="mt-4"
          variant="secondary"
          onClick={() => setPasswordOpen(true)}
        >
          {p.changePasswordButton}
        </Button>
      </div>

      <ConfirmCurrentPasswordDialog
        open={emailConfirmOpen}
        onOpenChange={setEmailConfirmOpen}
        title={p.confirmPasswordTitle}
        description={p.confirmPasswordDescription}
        confirmLabel={p.saveEmail}
        loading={saving}
        onConfirm={confirmSaveEmail}
      />

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        loading={saving}
        onConfirm={confirmChangePassword}
      />
    </AppPage>
  );
}

export default function ProfilPage() {
  return (
    <AuthGate>
      <ProfilContent />
    </AuthGate>
  );
}