"use client";

import { useEffect, useState } from "react";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { useFlash } from "@/components/flash/FlashProvider";
import {
  getPlatformAssistantSettings,
  getPlatformBillingSettings,
  getPlatformRegistrationSettings,
  getPlatformSmtpSettings,
  putPlatformAssistantSettings,
  putPlatformBillingSettings,
  putPlatformRegistrationSettings,
  putPlatformSmtpSettings,
  testPlatformSmtp,
} from "@/lib/api";

export default function PlatformSettingsPage() {
  const flash = useFlash();
  const [regOpen, setRegOpen] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [testTo, setTestTo] = useState("");
  const [clientKey, setClientKey] = useState("");
  const [serverKey, setServerKey] = useState("");
  const [isProd, setIsProd] = useState(false);
  const [graceDays, setGraceDays] = useState(3);
  const [asstOn, setAsstOn] = useState(false);
  const [asstKey, setAsstKey] = useState("");
  const [asstModel, setAsstModel] = useState("gpt-4o-mini");

  useEffect(() => {
    (async () => {
      try {
        const [reg, smtp, bill, asst] = await Promise.all([
          getPlatformRegistrationSettings(),
          getPlatformSmtpSettings(),
          getPlatformBillingSettings(),
          getPlatformAssistantSettings(),
        ]);
        setRegOpen(reg.publicRegistrationEnabled);
        setHost(smtp.host);
        setPort(smtp.port || 587);
        setSmtpUser(smtp.username);
        setFromEmail(smtp.fromEmail);
        setClientKey(bill.clientKey);
        setIsProd(bill.isProduction);
        setGraceDays(bill.graceDays);
        setAsstOn(asst.enabled);
        setAsstModel(asst.model || "gpt-4o-mini");
      } catch (e) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    })();
  }, [flash]);

  return (
    <AppPage>
      <PageHeader title="Pengaturan platform" subtitle="SMTP global, OpenAI, Midtrans, registrasi" />
      <section className="mb-8 max-w-lg space-y-3">
        <h2 className="text-sm font-semibold">Registrasi umum</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={regOpen} onChange={(e) => setRegOpen(e.target.checked)} />
          Buka pendaftaran usaha baru (/daftar)
        </label>
        <Button
          type="button"
          size="sm"
          onClick={() =>
            putPlatformRegistrationSettings({ publicRegistrationEnabled: regOpen })
              .then(() => flash.showSuccess("Disimpan"))
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Simpan registrasi
        </Button>
      </section>
      <section className="mb-8 max-w-lg space-y-3 border-t border-border pt-6">
        <h2 className="text-sm font-semibold">SMTP platform (default tenant)</h2>
        <Field label="Host" htmlFor="h">
          <input id="h" className={inputClassName()} value={host} onChange={(e) => setHost(e.target.value)} />
        </Field>
        <Field label="Port" htmlFor="pt">
          <input id="pt" type="number" className={inputClassName()} value={port} onChange={(e) => setPort(Number(e.target.value))} />
        </Field>
        <Field label="Username" htmlFor="su">
          <input id="su" className={inputClassName()} value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
        </Field>
        <Field label="Password baru" htmlFor="sp" optional>
          <input id="sp" type="password" className={inputClassName()} value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} />
        </Field>
        <Field label="From email" htmlFor="fe">
          <input id="fe" className={inputClassName()} value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} />
        </Field>
        <Button
          type="button"
          size="sm"
          onClick={() =>
            putPlatformSmtpSettings({
              host,
              port,
              username: smtpUser,
              password: smtpPass || undefined,
              fromEmail,
              fromName: "Qora Book",
              useTls: true,
            })
              .then(() => flash.showSuccess("SMTP disimpan"))
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Simpan SMTP
        </Button>
        <Field label="Tes kirim ke" htmlFor="tt">
          <input id="tt" className={inputClassName()} value={testTo} onChange={(e) => setTestTo(e.target.value)} />
        </Field>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() =>
            testPlatformSmtp(testTo)
              .then(() => flash.showSuccess("Email tes terkirim"))
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Tes SMTP
        </Button>
      </section>
      <section className="mb-8 max-w-lg space-y-3 border-t border-border pt-6">
        <h2 className="text-sm font-semibold">Midtrans</h2>
        <Field label="Client key" htmlFor="ck">
          <input id="ck" className={inputClassName()} value={clientKey} onChange={(e) => setClientKey(e.target.value)} />
        </Field>
        <Field label="Server key baru" htmlFor="sk" optional>
          <input id="sk" type="password" className={inputClassName()} value={serverKey} onChange={(e) => setServerKey(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isProd} onChange={(e) => setIsProd(e.target.checked)} />
          Production
        </label>
        <Field label="Grace hari setelah kedaluwarsa" htmlFor="gd">
          <input id="gd" type="number" className={inputClassName()} value={graceDays} onChange={(e) => setGraceDays(Number(e.target.value))} />
        </Field>
        <Button
          type="button"
          size="sm"
          onClick={() =>
            putPlatformBillingSettings({
              clientKey,
              serverKey: serverKey || undefined,
              isProduction: isProd,
              graceDays,
            })
              .then(() => flash.showSuccess("Midtrans disimpan"))
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Simpan Midtrans
        </Button>
        <p className="text-xs text-muted">
          URL notifikasi: <code>{`${typeof window !== "undefined" ? window.location.origin.replace(":3000", ":8080") : ""}/api/billing/midtrans/notification`}</code>
        </p>
      </section>
      <section className="max-w-lg space-y-3 border-t border-border pt-6">
        <h2 className="text-sm font-semibold">Asisten AI (default tenant)</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={asstOn} onChange={(e) => setAsstOn(e.target.checked)} />
          Aktifkan default platform
        </label>
        <Field label="Model" htmlFor="am">
          <input id="am" className={inputClassName()} value={asstModel} onChange={(e) => setAsstModel(e.target.value)} />
        </Field>
        <Field label="API key baru" htmlFor="ak" optional>
          <input id="ak" type="password" className={inputClassName()} value={asstKey} onChange={(e) => setAsstKey(e.target.value)} />
        </Field>
        <Button
          type="button"
          size="sm"
          onClick={() =>
            putPlatformAssistantSettings({
              enabled: asstOn,
              apiKey: asstKey || undefined,
              model: asstModel,
            })
              .then(() => flash.showSuccess("Asisten disimpan"))
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Simpan asisten
        </Button>
      </section>
    </AppPage>
  );
}