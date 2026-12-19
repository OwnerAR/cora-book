"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Alert } from "@/components/ui/qora-alert";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { AuthPageHeader } from "@/components/ui/AuthPageHeader";
import { BrandLogo } from "@/components/BrandLogo";
import { copy } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { getAuthConfig, getMe, login, verifyOtp } from "@/lib/api";

const c = copy.login;
const ORG_SLUG_KEY = "qora_org_slug";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orgSlug, setOrgSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"login" | "otp">("login");
  const [otpEmail, setOtpEmail] = useState("");
  const [emailOtpRequired, setEmailOtpRequired] = useState(false);
  const [publicRegistration, setPublicRegistration] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const idleNotice =
    searchParams.get("reason") === "idle" ? c.sessionIdleMessage : null;

  useEffect(() => {
    const saved = localStorage.getItem(ORG_SLUG_KEY);
    if (saved) setOrgSlug(saved);
    getMe()
      .then(() => router.replace("/"))
      .catch(() => {});
    getAuthConfig()
      .then((cfg) => {
        setEmailOtpRequired(cfg.emailOtpRequired);
        setPublicRegistration(!!cfg.publicRegistrationEnabled);
      })
      .catch(() => {});
  }, [router]);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const slug = orgSlug.trim().toLowerCase();
    try {
      localStorage.setItem(ORG_SLUG_KEY, slug);
      const res = await login(slug, email, password);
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
    const slug = orgSlug.trim().toLowerCase();
    try {
      await verifyOtp(slug, otpEmail, code);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode tidak valid");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-sm sm:p-8 dark:border-gray-800 dark:bg-white/3">
          <div className="mb-4 flex w-full justify-center lg:justify-start">
            <div className="w-full max-w-[12.5rem]">
              <BrandLogo className="mx-auto h-10 max-h-10 w-full lg:mx-0" align="center" />
            </div>
          </div>
          <AuthPageHeader
            title="Masuk Qora Book"
            subtitle="Pembukuan konter — satu kode usaha per konter Anda"
          />

          {emailOtpRequired && step === "login" && (
            <div className="mt-4">
              <Alert variant="info">
                Setelah password, kode 6 digit akan dikirim ke email Anda.
              </Alert>
            </div>
          )}

          {idleNotice && (
            <div className="mt-4">
              <Alert variant="info">{idleNotice}</Alert>
            </div>
          )}

          {error && (
            <div className="mt-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          {step === "login" ? (
            <form onSubmit={onLogin} className="mt-6 flex flex-col gap-4">
              <Field
                label={c.orgSlugLabel}
                htmlFor="login-org"
                hint={c.orgSlugHint}
              >
                <input
                  id="login-org"
                  required
                  autoComplete="organization"
                  placeholder={c.orgSlugPlaceholder}
                  className={inputClassName()}
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                />
              </Field>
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
              <Button
                type="submit"
                fullWidth
                loading={loading}
                loadingLabel="Memproses…"
              >
                Masuk
              </Button>
            </form>
          ) : (
            <form onSubmit={onVerifyOtp} className="mt-6 flex flex-col gap-4">
              <p className="text-sm text-muted">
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
              <Button
                type="submit"
                fullWidth
                loading={loading}
                loadingLabel="Memverifikasi…"
              >
                Verifikasi & masuk
              </Button>
              <Button
                type="button"
                variant="inline"
                className="w-full text-center"
                onClick={() => setStep("login")}
              >
                Kembali ke password
              </Button>
            </form>
          )}

          <p className="mt-4 text-center text-xs text-muted">{c.inviteHint}</p>
          <p className="mt-1 text-center text-xs text-muted">{c.platformHint}</p>
          {publicRegistration && (
            <p className="mt-2 text-center text-sm text-muted">
              <Link href="/daftar" className="font-medium text-brand hover:underline">
                {c.registerLink}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}