"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900">Pengaturan</h1>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {ok && (
        <p className="mt-2 text-sm text-emerald-700" role="status">
          {ok}
        </p>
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
        className="mt-6 space-y-3 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <h2 className="text-sm font-semibold">SMTP</h2>
        <input
          placeholder="Host"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={host}
          onChange={(e) => setHost(e.target.value)}
        />
        <input
          type="number"
          placeholder="Port"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={port}
          onChange={(e) => setPort(Number(e.target.value))}
        />
        <input
          placeholder="Username"
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password SMTP (kosongkan jika tidak diubah)"
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email pengirim"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={fromEmail}
          onChange={(e) => setFromEmail(e.target.value)}
        />
        <input
          placeholder="Nama pengirim"
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={fromName}
          onChange={(e) => setFromName(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={useTls}
            onChange={(e) => setUseTls(e.target.checked)}
          />
          Gunakan TLS
        </label>
        <button
          type="submit"
          className="w-full rounded-lg bg-zinc-900 py-2 text-sm text-white"
        >
          Simpan SMTP
        </button>
        <div className="flex gap-2">
          <input
            type="email"
            placeholder="Email tujuan tes"
            className="flex-1 rounded-lg border px-3 py-2 text-sm"
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
          />
          <button
            type="button"
            onClick={() => void onTestSmtp()}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Tes kirim
          </button>
        </div>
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