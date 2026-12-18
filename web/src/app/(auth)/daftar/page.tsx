"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/qora-alert";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { AuthPageHeader } from "@/components/ui/AuthPageHeader";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { getAuthConfig, getMe, registerBusiness } from "@/lib/api";

const r = copy.register;

export default function DaftarPage() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getMe()
      .then(() => router.replace("/"))
      .catch(() => {});
    getAuthConfig()
      .then((c) => setEnabled(!!c.publicRegistrationEnabled))
      .catch(() => setEnabled(false));
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await registerBusiness({
        businessName,
        branchName: branchName.trim() || undefined,
        ownerName,
        email,
        nomorHp: phone.trim() || undefined,
        password,
      });
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-sm sm:p-8 dark:border-gray-800 dark:bg-white/3">
          <div className="mb-4 flex justify-center lg:justify-start">
            <BrandLogo className="h-10 w-full max-w-[12.5rem]" align="center" />
          </div>
          <AuthPageHeader title={r.title} subtitle={r.subtitle} />

          {!enabled && (
            <div className="mt-4">
              <Alert variant="info">
                Pendaftaran umum belum dibuka di server ini. Hubungi penyedia
                layanan atau admin.
              </Alert>
            </div>
          )}

          {error && (
            <div className="mt-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className="mt-6 flex flex-col gap-4"
            aria-disabled={!enabled}
          >
            <Field label={r.businessNameLabel} htmlFor="reg-business">
              <input
                id="reg-business"
                required
                disabled={!enabled}
                className={inputClassName()}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </Field>
            <Field
              label={r.branchNameLabel}
              htmlFor="reg-branch"
              hint={r.branchNameHint}
              optional
            >
              <input
                id="reg-branch"
                disabled={!enabled}
                className={inputClassName()}
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
              />
            </Field>
            <Field label={r.ownerNameLabel} htmlFor="reg-owner">
              <input
                id="reg-owner"
                required
                disabled={!enabled}
                className={inputClassName()}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
              />
            </Field>
            <Field label="Email" htmlFor="reg-email">
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                disabled={!enabled}
                className={inputClassName()}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Nomor HP" htmlFor="reg-phone" optional>
              <input
                id="reg-phone"
                type="tel"
                disabled={!enabled}
                className={inputClassName()}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="reg-pass" hint={r.passwordHint}>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                disabled={!enabled}
                className={inputClassName()}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <p className="text-xs text-muted">{r.slugReveal}</p>
            <Button
              type="submit"
              fullWidth
              disabled={!enabled}
              loading={loading}
              loadingLabel="Membuat akun…"
            >
              {r.submitLabel}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            <Link href="/login" className="font-medium text-brand hover:underline">
              {r.loginLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}