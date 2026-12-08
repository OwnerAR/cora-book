"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAuthConfig, login, verifyOtp } from "@/lib/api";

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
      .then((c) => setEmailOtpRequired(c.emailOtpRequired))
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
        <h1 className="text-xl font-bold text-zinc-900">Masuk Qora Book</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Pembukuan konter pulsa
        </p>

        {!emailOtpRequired && step === "login" && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            2FA email nonaktif — disarankan aktifkan di pengaturan admin setelah
            SMTP siap.
          </p>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {step === "login" ? (
          <form onSubmit={onLogin} className="mt-6 flex flex-col gap-3">
            <label className="text-sm">
              <span className="text-zinc-600">Email</span>
              <input
                type="email"
                required
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="text-sm">
              <span className="text-zinc-600">Password</span>
              <input
                type="password"
                required
                minLength={8}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="mt-2 rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Memproses…" : "Lanjut"}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-zinc-600">
              Kode 6 digit dikirim ke <strong>{otpEmail}</strong>
            </p>
            <label className="text-sm">
              <span className="text-zinc-600">Kode OTP</span>
              <input
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 tracking-widest"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Memverifikasi…" : "Masuk"}
            </button>
            <button
              type="button"
              className="text-sm text-zinc-600 underline"
              onClick={() => setStep("login")}
            >
              Kembali
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-zinc-500">
          Instalasi baru? Hubungi admin untuk akun pertama (
          <Link href="/" className="underline">
            beranda
          </Link>
          ).
        </p>
      </div>
    </div>
  );
}