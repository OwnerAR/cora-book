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
  getPlatformFirebaseSettings,
  getPlatformRegistrationSettings,
  getPlatformSmtpSettings,
  putPlatformAssistantSettings,
  putPlatformBillingSettings,
  putPlatformFirebaseSettings,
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
  const [fbEnabled, setFbEnabled] = useState(false);
  const [fbApiKey, setFbApiKey] = useState("");
  const [fbAuthDomain, setFbAuthDomain] = useState("");
  const [fbProjectId, setFbProjectId] = useState("");
  const [fbMessagingSenderId, setFbMessagingSenderId] = useState("");
  const [fbWebAppId, setFbWebAppId] = useState("");
  const [fbWebMeasurementId, setFbWebMeasurementId] = useState("");
  const [fbLandingAppId, setFbLandingAppId] = useState("");
  const [fbLandingMeasurementId, setFbLandingMeasurementId] = useState("");
  const [fbServiceAccountJson, setFbServiceAccountJson] = useState("");
  const [fbServiceAccountConfigured, setFbServiceAccountConfigured] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [reg, smtp, bill, asst, fb] = await Promise.all([
          getPlatformRegistrationSettings(),
          getPlatformSmtpSettings(),
          getPlatformBillingSettings(),
          getPlatformAssistantSettings(),
          getPlatformFirebaseSettings(),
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
        setFbEnabled(fb.enabled);
        setFbApiKey(fb.apiKey);
        setFbAuthDomain(fb.authDomain);
        setFbProjectId(fb.projectId);
        setFbMessagingSenderId(fb.messagingSenderId);
        setFbWebAppId(fb.webAppId);
        setFbWebMeasurementId(fb.webMeasurementId);
        setFbLandingAppId(fb.landingAppId);
        setFbLandingMeasurementId(fb.landingMeasurementId);
        setFbServiceAccountConfigured(fb.serviceAccountConfigured);
      } catch (e) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    })();
  }, [flash]);

  return (
    <AppPage>
      <PageHeader
        title="Pengaturan platform"
        subtitle="SMTP, OpenAI, Midtrans, Firebase, registrasi"
      />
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
      <section className="mb-8 max-w-lg space-y-3 border-t border-border pt-6">
        <h2 className="text-sm font-semibold">Firebase & Google Analytics (GA4)</h2>
        <p className="text-xs text-muted">
          Buat dua aplikasi Web di Firebase Console (app + landing). Authorized domains: subdomain app
          dan domain marketing.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={fbEnabled}
            onChange={(e) => setFbEnabled(e.target.checked)}
          />
          Aktifkan Firebase Analytics
        </label>
        <Field label="API Key" htmlFor="fb-api">
          <input
            id="fb-api"
            className={inputClassName()}
            value={fbApiKey}
            onChange={(e) => setFbApiKey(e.target.value)}
          />
        </Field>
        <Field label="Auth domain" htmlFor="fb-ad">
          <input
            id="fb-ad"
            className={inputClassName()}
            value={fbAuthDomain}
            onChange={(e) => setFbAuthDomain(e.target.value)}
            placeholder="project.firebaseapp.com"
          />
        </Field>
        <Field label="Project ID" htmlFor="fb-pid">
          <input
            id="fb-pid"
            className={inputClassName()}
            value={fbProjectId}
            onChange={(e) => setFbProjectId(e.target.value)}
          />
        </Field>
        <Field label="Messaging Sender ID" htmlFor="fb-msg" optional>
          <input
            id="fb-msg"
            className={inputClassName()}
            value={fbMessagingSenderId}
            onChange={(e) => setFbMessagingSenderId(e.target.value)}
          />
        </Field>
        <h3 className="pt-2 text-sm font-medium">Aplikasi Qora Book (subdomain app)</h3>
        <Field label="App ID" htmlFor="fb-wapp">
          <input
            id="fb-wapp"
            className={inputClassName()}
            value={fbWebAppId}
            onChange={(e) => setFbWebAppId(e.target.value)}
          />
        </Field>
        <Field label="Measurement ID (GA4)" htmlFor="fb-wmeas">
          <input
            id="fb-wmeas"
            className={inputClassName()}
            value={fbWebMeasurementId}
            onChange={(e) => setFbWebMeasurementId(e.target.value)}
            placeholder="G-XXXXXXXX"
          />
        </Field>
        <h3 className="pt-2 text-sm font-medium">Landing marketing</h3>
        <Field label="App ID" htmlFor="fb-lapp">
          <input
            id="fb-lapp"
            className={inputClassName()}
            value={fbLandingAppId}
            onChange={(e) => setFbLandingAppId(e.target.value)}
          />
        </Field>
        <Field label="Measurement ID (GA4)" htmlFor="fb-lmeas">
          <input
            id="fb-lmeas"
            className={inputClassName()}
            value={fbLandingMeasurementId}
            onChange={(e) => setFbLandingMeasurementId(e.target.value)}
            placeholder="G-YYYYYYYY"
          />
        </Field>
        <Field
          label="Service account JSON (private key)"
          htmlFor="fb-sa"
          optional
          hint="Tempel file JSON dari Firebase → Project settings → Service accounts. Disimpan terenkripsi; tidak ditampilkan lagi."
        >
          <textarea
            id="fb-sa"
            className={`${inputClassName()} min-h-[8rem] font-mono text-xs`}
            value={fbServiceAccountJson}
            onChange={(e) => setFbServiceAccountJson(e.target.value)}
            placeholder={
              fbServiceAccountConfigured
                ? "Sudah terpasang — tempel hanya untuk mengganti"
                : "{ \"type\": \"service_account\", ... }"
            }
          />
        </Field>
        {fbServiceAccountConfigured && (
          <p className="text-xs text-muted">Service account sudah terpasang.</p>
        )}
        <Button
          type="button"
          size="sm"
          onClick={() =>
            putPlatformFirebaseSettings({
              enabled: fbEnabled,
              apiKey: fbApiKey,
              authDomain: fbAuthDomain,
              projectId: fbProjectId,
              messagingSenderId: fbMessagingSenderId,
              webAppId: fbWebAppId,
              webMeasurementId: fbWebMeasurementId,
              landingAppId: fbLandingAppId,
              landingMeasurementId: fbLandingMeasurementId,
              serviceAccountJson: fbServiceAccountJson || undefined,
            })
              .then(async () => {
                flash.showSuccess("Firebase disimpan");
                setFbServiceAccountJson("");
                const fb = await getPlatformFirebaseSettings();
                setFbServiceAccountConfigured(fb.serviceAccountConfigured);
              })
              .catch((e) => flash.showError(e instanceof Error ? e.message : "Gagal"))
          }
        >
          Simpan Firebase
        </Button>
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