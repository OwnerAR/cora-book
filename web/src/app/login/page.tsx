"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppFooter } from "@/components/AppFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { copy } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { getAuthConfig, getMe, login, verifyOtp } from "@/lib/api";

const c = copy.login;
const ORG_SLUG_KEY = "qora_org_slug";

export default function LoginPage() {
  const router = useRouter();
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
    <div className="flex min-h-screen flex-col bg-background px-4">
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex w-full justify-center px-1">
            <div className="w-full max-w-[12.5rem]">
              <BrandLogo className="mx-auto h-10 max-h-10 w-full" align="center" />
            </div>
          </div>
          <PageHeader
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
      <AppFooter compact />
    </div>
  );
}