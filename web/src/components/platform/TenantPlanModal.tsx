"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/qora-alert";
import { Field, selectClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { copy } from "@/lib/copy";
import { formatRupiah, patchPlatformOrganization } from "@/lib/api";
import type { BillingPlan, OrganizationSummary } from "@/lib/types";

const t = copy.platform.tenants;

type TenantPlanModalProps = {
  open: boolean;
  org: OrganizationSummary | null;
  plans: BillingPlan[];
  onClose: () => void;
  onSaved: () => void;
};

function toDateInputValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function TenantPlanModal({
  open,
  org,
  plans,
  onClose,
  onSaved,
}: TenantPlanModalProps) {
  const [planId, setPlanId] = useState("");
  const [expires, setExpires] = useState("");
  const [billingStatus, setBillingStatus] = useState("active");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !org) return;
    setError(null);
    const match = plans.find((p) => p.code === org.planCode);
    setPlanId(match?.id ?? plans[0]?.id ?? "");
    setExpires(toDateInputValue(org.planExpiresAt));
    setBillingStatus(org.billingStatus || "active");
  }, [open, org, plans]);

  if (!org) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!org) return;
    if (!planId) {
      setError("Pilih paket");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body: Parameters<typeof patchPlatformOrganization>[1] = {
        planId,
        billingStatus,
      };
      if (expires.trim()) {
        body.planExpiresAt = `${expires.trim()}T12:00:00.000Z`;
      }
      await patchPlatformOrganization(org.id, body);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={t.planModalTitle} onClose={onClose}>
      <p className="text-sm text-muted mb-4">
        {org.name} · <span className="font-mono text-xs">{org.slug}</span>
      </p>
      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label={t.planLabel} htmlFor="tenant-plan">
          <select
            id="tenant-plan"
            className={selectClassName()}
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            required
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.priceIdr > 0
                  ? ` — ${formatRupiah(p.priceIdr)} / ${p.durationDays} hari`
                  : " — Gratis"}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.planExpiresLabel} htmlFor="tenant-expires" hint={t.planExpiresHint} optional>
          <input
            id="tenant-expires"
            type="date"
            className={selectClassName()}
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
          />
        </Field>
        <Field label={t.billingStatusLabel} htmlFor="tenant-billing">
          <select
            id="tenant-billing"
            className={selectClassName()}
            value={billingStatus}
            onChange={(e) => setBillingStatus(e.target.value)}
          >
            <option value="active">{t.billingActive}</option>
            <option value="trialing">{t.billingTrialing}</option>
            <option value="past_due">{t.billingPastDue}</option>
            <option value="cancelled">{t.billingCancelled}</option>
          </select>
        </Field>
        <Button type="submit" loading={saving} loadingLabel="Menyimpan…">
          {t.savePlan}
        </Button>
      </form>
    </Modal>
  );
}