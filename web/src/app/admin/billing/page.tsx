"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { QoraBillingInvoicesTable } from "@/components/qora/billing/QoraBillingInvoicesTable";
import { QoraBillingPlanCard } from "@/components/qora/billing/QoraBillingPlanCard";
import { QoraBillingUpgradeSection } from "@/components/qora/billing/QoraBillingUpgradeSection";
import { useFlash } from "@/components/flash/FlashProvider";
import {
  billingCheckout,
  getBillingInvoices,
  getBillingPlans,
  getBillingStatus,
  getMe,
} from "@/lib/api";
import type { BillingInvoice, BillingPlan, BillingStatus } from "@/lib/types";
import { copy } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";

const b = copy.billingPage;
const a = copy.admin;

function checkoutUserMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  const lower = msg.toLowerCase();
  if (
    lower.includes("midtrans") ||
    lower.includes("kunci server") ||
    lower.includes("signature")
  ) {
    return a.billingCheckoutErrorGeneric;
  }
  return msg || a.billingCheckoutErrorGeneric;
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
  const [allPlans, setAllPlans] = useState<BillingPlan[]>([]);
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
    setAllPlans(p);
    setPlans(p.filter((x) => x.priceIdr > 0));
    setInvoices(i);
  }, []);

  useEffect(() => {
    load().catch((e) =>
      flash.showError(e instanceof Error ? e.message : "Gagal memuat"),
    );
  }, [load, flash]);

  const activePlan = useMemo(() => {
    if (!status) return undefined;
    return allPlans.find((p) => p.code === status.planCode);
  }, [allPlans, status]);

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
            flash.showSuccess(
              "Pembayaran berhasil — paket akan aktif setelah notifikasi",
            );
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
    <AppPage width="wide">
      {snapSrc && (
        <Script src={snapSrc} data-client-key={clientKey} strategy="lazyOnload" />
      )}
      <PageHeader title={b.pageTitle} subtitle={b.pageSubtitle} />

      {status && (
        <>
          <QoraBillingPlanCard status={status} activePlan={activePlan} />
          <QoraBillingUpgradeSection
            plans={plans}
            payOnline={payOnline}
            onCheckout={(code) => void checkout(code)}
          />
        </>
      )}

      <QoraBillingInvoicesTable invoices={invoices} />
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