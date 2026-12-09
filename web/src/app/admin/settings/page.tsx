"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { btnPrimaryFull } from "@/lib/uiClasses";
import { copy } from "@/lib/copy";
import {
  getMe,
  getSecuritySettings,
  getSmtpSettings,
  patchSecuritySettings,
  putSmtpSettings,
  testSmtp,
} from "@/lib/api";

function AdminSettingsContent() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [emailOtpRequired, setEmailOtpRequired] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState(587);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [fromName, setFromName] = useState("Qora Book");
  const [useTls, setUseTls] = useState(true);
  const [testTo, setTestTo] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const me = await getMe();
        if (me.role !== "admin") {
          router.replace("/");
          return;
        }
        setTestTo(me.email);
        const [sec, smtp] = await Promise.all([
          getSecuritySettings(),
          getSmtpSettings(),
        ]);
        setEmailOtpRequired(sec.emailOtpRequired);
        setHost(smtp.host);
        setPort(smtp.port || 587);
        setUsername(smtp.username);
        setFromEmail(smtp.fromEmail);
        setFromName(smtp.fromName || "Qora Book");
        setUseTls(smtp.useTls);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    })();
  }, [router]);

  async function saveSmtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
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
      setOk("Pengaturan SMTP disimpan");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan SMTP");
    }
  }

  async function onTestSmtp() {
    setError(null);
    setOk(null);
    try {
      await testSmtp(testTo);
      setOk("Email uji terkirim");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tes SMTP gagal");
    }
  }

  async function onToggle2fa() {
    setError(null);
    setOk(null);
    const next = !emailOtpRequired;
    try {
      await patchSecuritySettings(next);
      setEmailOtpRequired(next);
      setOk(next ? "2FA email diaktifkan" : "2FA email dinonaktifkan");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengubah 2FA");
    }
  }

  const a = copy.admin;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Pengaturan" subtitle={a.settingsSubtitle} />
      {error && (
        <div className="mt-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {ok && (
        <div className="mt-2">
          <Alert variant="success">{ok}</Alert>
        </div>
      )}

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Keamanan (2FA email)</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Jika aktif, setelah password benar sistem mengirim kode 6 digit ke
          email. SMTP harus sudah dikonfigurasi.
        </p>
        <button
          type="button"
          onClick={() => void onToggle2fa()}
          className="mt-3 rounded-lg border border-zinc-300 px-4 py-2 text-sm"
        >
          {emailOtpRequired ? "Nonaktifkan 2FA" : "Aktifkan 2FA"}
        </button>
      </section>

      <form
        onSubmit={saveSmtp}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <h2 className="text-sm font-semibold">SMTP (kirim email OTP)</h2>
        <Field label="Host SMTP" htmlFor="smtp-host" hint={a.smtpHostHint}>
          <input
            id="smtp-host"
            required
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
        <label className="flex items-center gap-2 text-sm text-zinc-800">
          <input
            type="checkbox"
            checked={useTls}
            onChange={(e) => setUseTls(e.target.checked)}
          />
          Gunakan TLS (disarankan untuk port 587)
        </label>
        <button
          type="submit"
          className={btnPrimaryFull}
        >
          Simpan SMTP
        </button>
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
            <button
              type="button"
              onClick={() => void onTestSmtp()}
              className="min-h-11 shrink-0 rounded-lg border px-4 py-2 text-sm"
            >
              Tes kirim
            </button>
          </div>
        </Field>
      </form>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <AuthGate>
      <AdminSettingsContent />
    </AuthGate>
  );
}