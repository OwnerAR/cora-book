"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { copy } from "@/lib/copy";
import { getAuthConfig, login, verifyOtp } from "@/lib/api";

const c = copy.login;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"login" | "otp">("login");
  const [otpEmail, setOtpEmail] = useState("");
  const [emailOtpRequired, setEmailOtpRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getAuthConfig()
      .then((cfg) => setEmailOtpRequired(cfg.emailOtpRequired))
      .catch(() => {});
  }, []);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await login(email, password);
      if (res.otpRequired) {
        setStep("otp");
        setOtpEmail(res.email ?? email);
      } else {
        router.replace("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setLoading(false);
    }
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await verifyOtp(otpEmail, code);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode tidak valid");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 px-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <PageHeader
          title="Masuk Qora Book"
          subtitle="Pembukuan konter pulsa — akun dari admin cabang"
        />

        {emailOtpRequired && step === "login" && (
          <div className="mt-4">
            <Alert variant="info">
              Setelah password, kode 6 digit akan dikirim ke email Anda.
            </Alert>
          </div>
        )}

        {error && (
          <div className="mt-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        {step === "login" ? (
          <form onSubmit={onLogin} className="mt-6 flex flex-col gap-4">
            <Field label="Email" htmlFor="login-email" hint={c.emailHint}>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder={c.emailPlaceholder}
                className={inputClassName()}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="login-password" hint={c.passwordHint}>
              <input
                id="login-password"
                type="password"
                required
                minLength={8}
                autoComplete="current-password"
                placeholder={c.passwordPlaceholder}
                className={inputClassName()}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Memproses…" : "Masuk"}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="mt-6 flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Kode 6 digit dikirim ke <strong>{otpEmail}</strong>
            </p>
            <Field
              label="Kode OTP"
              htmlFor="login-otp"
              hint="Cek inbox atau folder spam."
            >
              <input
                id="login-otp"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                placeholder="123456"
                className={`${inputClassName()} tracking-widest`}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </Field>
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Memverifikasi…" : "Verifikasi & masuk"}
            </button>
            <button
              type="button"
              className="text-sm text-zinc-600 underline"
              onClick={() => setStep("login")}
            >
              Kembali ke password
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-zinc-500">
          Belum punya akun? Hubungi admin cabang.
        </p>
      </div>
    </div>
  );
}