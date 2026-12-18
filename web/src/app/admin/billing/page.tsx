"use client";

import { useCallback, useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/qora-alert";
import { useFlash } from "@/components/flash/FlashProvider";
import {
  billingCheckout,
  formatRupiah,
  getBillingInvoices,
  getBillingPlans,
  getBillingStatus,
  getMe,
} from "@/lib/api";
import type { BillingInvoice, BillingPlan, BillingStatus } from "@/lib/types";
import { copy } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";

const b = copy.admin;

function checkoutUserMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  const lower = msg.toLowerCase();
  if (
    lower.includes("midtrans") ||
    lower.includes("kunci server") ||
    lower.includes("signature")
  ) {
    return b.billingCheckoutErrorGeneric;
  }
  return msg || b.billingCheckoutErrorGeneric;
}

declare global {
  interface Window {
    snap?: { pay: (token: string, opts?: Record<string, unknown>) => void };
  }
}

function BillingContent() {
  const flash = useFlash();
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [snapSrc, setSnapSrc] = useState("");
  const [clientKey, setClientKey] = useState("");

  const load = useCallback(async () => {
    const [s, p, i] = await Promise.all([
      getBillingStatus(),
      getBillingPlans(),
      getBillingInvoices(),
    ]);
    setStatus(s);
    setPlans(p.filter((x) => x.priceIdr > 0));
    setInvoices(i);
  }, []);

  useEffect(() => {
    load().catch((e) =>
      flash.showError(e instanceof Error ? e.message : "Gagal memuat"),
    );
  }, [load, flash]);

  async function checkout(planCode: string) {
    try {
      const res = await billingCheckout(planCode);
      setClientKey(res.clientKey);
      setSnapSrc(
        res.isProduction
          ? "https://app.midtrans.com/snap/snap.js"
          : "https://app.sandbox.midtrans.com/snap/snap.js",
      );
      const tryPay = () => {
        if (!window.snap) {
          setTimeout(tryPay, 200);
          return;
        }
        window.snap.pay(res.snapToken, {
          onSuccess: () => {
            flash.showSuccess("Pembayaran berhasil — paket akan aktif setelah notifikasi");
            void load();
          },
          onPending: () => flash.showSuccess("Menunggu pembayaran"),
          onError: () => flash.showError("Pembayaran gagal atau dibatalkan"),
        });
      };
      tryPay();
    } catch (e) {
      flash.showError(checkoutUserMessage(e));
    }
  }

  const payOnline = status?.onlinePaymentEnabled ?? false;

  return (
    <AppPage>
      {snapSrc && (
        <Script src={snapSrc} data-client-key={clientKey} strategy="lazyOnload" />
      )}
      <PageHeader title="Paket & tagihan" subtitle="Perpanjang langganan usaha Anda" />
      {status?.writeBlocked && (
        <Alert variant="error">
          Paket kedaluwarsa — perpanjang untuk mencatat transaksi lagi (grace{" "}
          {status.graceDays} hari).
        </Alert>
      )}
      {status && !payOnline && (
        <div className="mb-4">
          <Alert variant="info">{b.billingOnlinePaymentDisabled}</Alert>
        </div>
      )}
      {status && (
        <dl className="mb-6 grid gap-2 rounded-lg border border-border bg-surface p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Paket aktif</dt>
            <dd className="font-medium">{status.planName}</dd>
          </div>
          <div>
            <dt className="text-muted">Berlaku sampai</dt>
            <dd>
              {status.planExpiresAt
                ? new Date(status.planExpiresAt).toLocaleDateString("id-ID")
                : "Tidak terbatas (gratis)"}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Cabang</dt>
            <dd>
              {status.branchCount} / {status.maxBranches}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Pengguna</dt>
            <dd>
              {status.userCount} / {status.maxUsers}
            </dd>
          </div>
        </dl>
      )}
      <h2 className="mb-2 text-sm font-semibold">Upgrade paket</h2>
      <ul className="mb-8 space-y-2">
        {plans.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
          >
            <span>
              {p.name} — {formatRupiah(p.priceIdr)} / {p.durationDays} hari
            </span>
            <Button
              type="button"
              size="sm"
              disabled={!payOnline}
              onClick={() => void checkout(p.code)}
            >
              {payOnline ? b.billingPayButton : b.billingPayButtonDisabled}
            </Button>
          </li>
        ))}
      </ul>
      <h2 className="mb-2 text-sm font-semibold">Riwayat</h2>
      <ul className="text-sm">
        {invoices.map((i) => (
          <li key={i.id} className="border-b border-border py-2">
            {i.planCode} · {formatRupiah(i.amountIdr)} · {i.status}
          </li>
        ))}
      </ul>
    </AppPage>
  );
}

export default function AdminBillingPage() {
  const router = useRouter();

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      if (me.role !== "admin") router.replace("/");
    } catch {
      if (isActive()) router.replace("/login");
    }
  }, [router]);

  return (
    <AuthGate>
      <BillingContent />
    </AuthGate>
  );
}