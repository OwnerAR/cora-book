"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/qora-alert";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppFooter } from "@/components/AppFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { acceptInvitation, getInvitationPreview } from "@/lib/api";
import type { InvitationPreview } from "@/lib/types";

export function UndanganClient({ token }: { token: string }) {
  const router = useRouter();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    getInvitationPreview(token)
      .then(setPreview)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Undangan tidak valid"),
      );
  }, [token]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      await acceptInvitation({
        token,
        name,
        nomorHp: phone.trim() || undefined,
        password,
      });
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerima undangan");
    } finally {
      setLoading(false);
    }
  }

  const blocked =
    preview?.accepted || preview?.expired || !preview;

  return (
    <div className="flex min-h-screen flex-col bg-background px-4">
      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="mb-4 flex justify-center">
            <BrandLogo className="h-10 w-full max-w-[12.5rem]" align="center" />
          </div>
          <PageHeader
            title="Terima undangan"
            subtitle={
              preview
                ? `${preview.organizationName} · ${preview.role === "admin" ? "Admin usaha" : "Kasir"}`
                : "Memuat undangan…"
            }
          />

          {preview && (
            <p className="mt-2 text-sm text-muted">
              Login nanti pakai kode usaha{" "}
              <strong className="text-foreground">{preview.organizationSlug}</strong>{" "}
              dan email <strong className="text-foreground">{preview.email}</strong>.
            </p>
          )}

          {preview?.accepted && (
            <Alert variant="info">Undangan ini sudah dipakai.</Alert>
          )}
          {preview?.expired && (
            <Alert variant="error">Undangan kedaluwarsa. Minta admin kirim ulang.</Alert>
          )}

          {error && (
            <div className="mt-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          {!blocked && preview && (
            <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
              <Field label="Nama Anda" htmlFor="inv-name">
                <input
                  id="inv-name"
                  required
                  className={inputClassName()}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Nomor HP" htmlFor="inv-phone" optional>
                <input
                  id="inv-phone"
                  type="tel"
                  className={inputClassName()}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </Field>
              <Field label="Password baru" htmlFor="inv-pass" hint="Minimal 8 karakter">
                <input
                  id="inv-pass"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={inputClassName()}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" fullWidth loading={loading} loadingLabel="Menyimpan…">
                Aktifkan akun & masuk
              </Button>
            </form>
          )}
        </div>
      </div>
      <AppFooter compact />
    </div>
  );
}