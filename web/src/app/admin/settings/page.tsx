"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { useAssistant } from "@/components/assistant/AssistantProvider";
import { Field, inputClassName, selectClassName } from "@/components/ui/qora-field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import {
  getMe,
  getAssistantSettings,
  getAdminOrganization,
  getGeneralSettings,
  getSecuritySettings,
  patchAdminOrganization,
  putGeneralSettings,
  REPORT_TIMEZONE_OPTIONS,
  getSmtpSettings,
  patchSecuritySettings,
  putAssistantSettings,
  putSmtpSettings,
  testSmtp,
} from "@/lib/api";

function AdminSettingsContent() {
  const flash = useFlash();
  const router = useRouter();
  const [emailOtpRequired, setEmailOtpRequired] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState(587);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [fromName, setFromName] = useState("Qora Book");
  const [useTls, setUseTls] = useState(true);
  const [testTo, setTestTo] = useState("");
  const [assistantEnabled, setAssistantEnabled] = useState(false);
  const [assistantModel, setAssistantModel] = useState("gpt-4o-mini");
  const [assistantApiKey, setAssistantApiKey] = useState("");
  const [assistantHasKey, setAssistantHasKey] = useState(false);
  const [reportTimezone, setReportTimezone] = useState("Asia/Jakarta");
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [orgOwnerName, setOrgOwnerName] = useState("");
  const [orgAddress, setOrgAddress] = useState("");
  const [orgContactEmail, setOrgContactEmail] = useState("");
  const [orgContactPhone, setOrgContactPhone] = useState("");
  const [orgBusinessType, setOrgBusinessType] = useState("");
  const [orgDescription, setOrgDescription] = useState("");
  const [orgSaving, setOrgSaving] = useState(false);
  const { refreshStatus: refreshAssistantStatus } = useAssistant();

  useEffect(() => {
    (async () => {
      try {
        const me = await getMe();
        if (me.role !== "admin") {
          router.replace("/");
          return;
        }
        setTestTo(me.email);
        const [org, sec, smtp, asst, general] = await Promise.all([
          getAdminOrganization(),
          getSecuritySettings(),
          getSmtpSettings(),
          getAssistantSettings(),
          getGeneralSettings(),
        ]);
        setOrgName(org.name);
        setOrgSlug(org.slug);
        setOrgOwnerName(org.ownerName ?? "");
        setOrgAddress(org.address ?? "");
        setOrgContactEmail(org.contactEmail ?? "");
        setOrgContactPhone(org.contactPhone ?? "");
        setOrgBusinessType(org.businessType ?? "");
        setOrgDescription(org.description ?? "");
        setEmailOtpRequired(sec.emailOtpRequired);
        setHost(smtp.host);
        setPort(smtp.port || 587);
        setUsername(smtp.username);
        setFromEmail(smtp.fromEmail);
        setFromName(smtp.fromName || "Qora Book");
        setUseTls(smtp.useTls);
        setAssistantEnabled(asst.enabled);
        setAssistantModel(asst.model || "gpt-4o-mini");
        setAssistantHasKey(asst.hasApiKey);
        setReportTimezone(general.reportTimezone || "Asia/Jakarta");
      } catch (e) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    })();
  }, [router, flash]);

  async function saveSmtp(e: React.FormEvent) {
    e.preventDefault();
    try {
      await putSmtpSettings({
        host,
        port,
        username,
        password: password || undefined,
        fromEmail,
        fromName,
        useTls,
      });
      setPassword("");
      flash.showSuccess("Pengaturan SMTP disimpan");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan SMTP");
    }
  }

  async function onTestSmtp() {
    try {
      await testSmtp(testTo);
      flash.showSuccess("Email uji terkirim");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Tes SMTP gagal");
    }
  }

  async function saveOrganization(e: React.FormEvent) {
    e.preventDefault();
    setOrgSaving(true);
    try {
      const org = await patchAdminOrganization({
        name: orgName.trim(),
        ownerName: orgOwnerName.trim(),
        address: orgAddress.trim(),
        contactEmail: orgContactEmail.trim(),
        contactPhone: orgContactPhone.trim(),
        businessType: orgBusinessType.trim(),
        description: orgDescription.trim(),
      });
      setOrgName(org.name);
      setOrgSlug(org.slug);
      setOrgOwnerName(org.ownerName);
      setOrgAddress(org.address);
      setOrgContactEmail(org.contactEmail);
      setOrgContactPhone(org.contactPhone);
      setOrgBusinessType(org.businessType);
      setOrgDescription(org.description);
      flash.showSuccess("Detail usaha disimpan");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setOrgSaving(false);
    }
  }

  async function saveGeneral(e: React.FormEvent) {
    e.preventDefault();
    try {
      await putGeneralSettings({ reportTimezone });
      flash.showSuccess("Pengaturan laporan disimpan");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }

  async function saveAssistant(e: React.FormEvent) {
    e.preventDefault();
    try {
      await putAssistantSettings({
        enabled: assistantEnabled,
        apiKey: assistantApiKey || undefined,
        model: assistantModel,
      });
      setAssistantApiKey("");
      setAssistantHasKey(true);
      await refreshAssistantStatus();
      flash.showSuccess("Pengaturan AI disimpan");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan AI");
    }
  }

  async function onToggle2fa() {
    const next = !emailOtpRequired;
    try {
      await patchSecuritySettings(next);
      setEmailOtpRequired(next);
      flash.showSuccess(next ? "2FA email diaktifkan" : "2FA email dinonaktifkan");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal mengubah 2FA");
    }
  }

  const a = copy.admin;

  return (
    <AppPage>
      <PageHeader title="Pengaturan" subtitle={a.settingsSubtitle} />

      <form
        onSubmit={saveOrganization}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
      >
        <h2 className="text-sm font-semibold">{a.orgProfileSectionTitle}</h2>
        <p className="text-sm text-muted">{a.orgProfileSectionHint}</p>
        <Field label={a.orgOwnerNameLabel} htmlFor="org-owner">
          <input
            id="org-owner"
            required
            className={inputClassName()}
            value={orgOwnerName}
            onChange={(e) => setOrgOwnerName(e.target.value)}
          />
        </Field>
        <Field label={a.orgNameLabel} htmlFor="org-name">
          <input
            id="org-name"
            required
            className={inputClassName()}
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
          />
        </Field>
        <Field label={a.orgAddressLabel} htmlFor="org-address">
          <input
            id="org-address"
            required
            className={inputClassName()}
            value={orgAddress}
            onChange={(e) => setOrgAddress(e.target.value)}
          />
        </Field>
        <Field label={a.orgContactEmailLabel} htmlFor="org-email">
          <input
            id="org-email"
            type="email"
            required
            className={inputClassName()}
            value={orgContactEmail}
            onChange={(e) => setOrgContactEmail(e.target.value)}
          />
        </Field>
        <Field label={a.orgContactPhoneLabel} htmlFor="org-phone">
          <input
            id="org-phone"
            type="tel"
            required
            className={inputClassName()}
            value={orgContactPhone}
            onChange={(e) => setOrgContactPhone(e.target.value)}
          />
        </Field>
        <Field label={a.orgBusinessTypeLabel} htmlFor="org-type">
          <input
            id="org-type"
            required
            placeholder="Mis. konter pulsa & PPOB"
            className={inputClassName()}
            value={orgBusinessType}
            onChange={(e) => setOrgBusinessType(e.target.value)}
          />
        </Field>
        <Field label={a.orgDescriptionLabel} htmlFor="org-desc">
          <textarea
            id="org-desc"
            required
            rows={3}
            className={inputClassName()}
            value={orgDescription}
            onChange={(e) => setOrgDescription(e.target.value)}
          />
        </Field>
        <Field label={a.orgSlugLabel} htmlFor="org-slug">
          <input
            id="org-slug"
            readOnly
            className={`${inputClassName()} font-mono`}
            value={orgSlug}
          />
        </Field>
        <Button type="submit" loading={orgSaving} loadingLabel="Menyimpan…">
          Simpan detail usaha
        </Button>
      </form>

      <form
        onSubmit={saveGeneral}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
      >
        <h2 className="text-sm font-semibold">{a.reportTimezoneSectionTitle}</h2>
        <Field
          label={a.reportTimezoneLabel}
          htmlFor="report-timezone"
          hint={a.reportTimezoneFieldHint}
        >
          <select
            id="report-timezone"
            className={selectClassName()}
            value={reportTimezone}
            onChange={(e) => setReportTimezone(e.target.value)}
          >
            {REPORT_TIMEZONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" fullWidth>
          Simpan zona waktu laporan
        </Button>
      </form>

      <section className="mt-6 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold">Keamanan (2FA email)</h2>
        <p className="mt-1 text-sm text-muted">
          Jika aktif, setelah password benar sistem mengirim kode 6 digit ke
          email. SMTP harus sudah dikonfigurasi.
        </p>
        <Button
          type="button"
          variant="secondary"
          className="mt-3"
          onClick={() => void onToggle2fa()}
        >
          {emailOtpRequired ? "Nonaktifkan 2FA" : "Aktifkan 2FA"}
        </Button>
      </section>

      <form
        onSubmit={saveSmtp}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
      >
        <h2 className="text-sm font-semibold">SMTP usaha (opsional)</h2>
        <p className="text-sm text-muted">
          Kosongkan host untuk memakai SMTP default platform. Dipakai untuk OTP dan email internal usaha.
        </p>
        <Field label="Host SMTP" htmlFor="smtp-host" hint={a.smtpHostHint}>
          <input
            id="smtp-host"
            placeholder={a.smtpHostPlaceholder}
            className={inputClassName()}
            value={host}
            onChange={(e) => setHost(e.target.value)}
          />
        </Field>
        <Field label="Port" htmlFor="smtp-port" hint={a.smtpPortHint}>
          <input
            id="smtp-port"
            type="number"
            required
            placeholder="587"
            className={inputClassName()}
            value={port}
            onChange={(e) => setPort(Number(e.target.value))}
          />
        </Field>
        <Field label="Username SMTP" htmlFor="smtp-user" hint={a.smtpUserHint}>
          <input
            id="smtp-user"
            placeholder="user@email.com"
            className={inputClassName()}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>
        <Field
          label="Password SMTP"
          htmlFor="smtp-pass"
          optional
          hint="Kosongkan jika tidak mengubah password yang sudah tersimpan."
        >
          <input
            id="smtp-pass"
            type="password"
            placeholder="••••••••"
            className={inputClassName()}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Email pengirim" htmlFor="smtp-from" hint={a.smtpFromHint}>
          <input
            id="smtp-from"
            type="email"
            required
            placeholder="noreply@konteranda.com"
            className={inputClassName()}
            value={fromEmail}
            onChange={(e) => setFromEmail(e.target.value)}
          />
        </Field>
        <Field label="Nama pengirim" htmlFor="smtp-from-name">
          <input
            id="smtp-from-name"
            placeholder="Qora Book"
            className={inputClassName()}
            value={fromName}
            onChange={(e) => setFromName(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={useTls}
            onChange={(e) => setUseTls(e.target.checked)}
          />
          Gunakan TLS (disarankan untuk port 587)
        </label>
        <Button type="submit" fullWidth>
          Simpan SMTP
        </Button>
        <Field
          label="Tes kirim email"
          htmlFor="smtp-test"
          hint={a.smtpTestHint}
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="smtp-test"
              type="email"
              placeholder="admin@konteranda.com"
              className={inputClassName("flex-1")}
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
            />
            <Button
              type="button"
              variant="secondary"
              className="shrink-0"
              onClick={() => void onTestSmtp()}
            >
              Tes kirim
            </Button>
          </div>
        </Field>
      </form>

      <form
        onSubmit={saveAssistant}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
      >
        <h2 className="text-sm font-semibold">{a.assistantSectionTitle}</h2>
        <p className="text-sm text-muted">{a.assistantSectionHint}</p>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={assistantEnabled}
            onChange={(e) => setAssistantEnabled(e.target.checked)}
          />
          {a.assistantEnabledLabel}
        </label>
        <Field
          label="API key OpenAI"
          htmlFor="openai-key"
          optional={assistantHasKey}
          hint={a.assistantApiKeyHint}
        >
          <input
            id="openai-key"
            type="password"
            placeholder={assistantHasKey ? "••••••••" : "sk-…"}
            className={inputClassName()}
            value={assistantApiKey}
            onChange={(e) => setAssistantApiKey(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Model" htmlFor="openai-model" hint={a.assistantModelHint}>
          <select
            id="openai-model"
            className={selectClassName()}
            value={assistantModel}
            onChange={(e) => setAssistantModel(e.target.value)}
          >
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4.1-mini">gpt-4.1-mini</option>
            <option value="gpt-4.1">gpt-4.1</option>
          </select>
        </Field>
        <Button type="submit" fullWidth>
          {a.assistantSave}
        </Button>
      </form>
    </AppPage>
  );
}

export default function AdminSettingsPage() {
  return (
    <AuthGate>
      <AdminSettingsContent />
    </AuthGate>
  );
}