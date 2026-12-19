"use client";

import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { QoraProfilePersonalCard } from "@/components/qora/profile/QoraProfilePersonalCard";
import { QoraProfileSecurityCard } from "@/components/qora/profile/QoraProfileSecurityCard";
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
    <AppPage width="wide">
      <PageHeader title={p.title} subtitle={p.pageSubtitle} />

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <QoraProfilePersonalCard
            user={user}
            newEmail={newEmail}
            onNewEmailChange={setNewEmail}
            emailDirty={emailDirty}
            saving={saving}
            onRequestSaveEmail={requestSaveEmail}
          />
        </div>
        <div className="xl:col-span-4">
          <QoraProfileSecurityCard onChangePassword={() => setPasswordOpen(true)} />
        </div>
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