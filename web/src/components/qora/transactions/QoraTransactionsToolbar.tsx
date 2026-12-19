"use client";

import type { FormEvent } from "react";
import { CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Field, inputClassName, selectClassName } from "@/components/ui/qora-field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { SearchIcon } from "@/icons";
import { cn } from "@/utils";

const LIMIT_PRESETS = [10, 20, 50, 100, 200] as const;

export type QoraTransactionsToolbarProps = {
  sectionTitle?: string;
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder: string;
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onReset: () => void;
  showReset: boolean;
  loading: boolean;
  limitLabel: string;
  customLimitLabel: string;
  limit: number;
  customMode: boolean;
  customLimitInput: string;
  onPresetLimitChange: (value: string) => void;
  onCustomLimitInputChange: (v: string) => void;
  onApplyCustomLimit: () => void;
  className?: string;
};

export function QoraTransactionsToolbar({
  sectionTitle = "Riwayat transaksi",
  search,
  onSearchChange,
  searchPlaceholder,
  from,
  to,
  onFromChange,
  onToChange,
  onSubmit,
  onReset,
  showReset,
  loading,
  limitLabel,
  customLimitLabel,
  limit,
  customMode,
  customLimitInput,
  onPresetLimitChange,
  onCustomLimitInputChange,
  onApplyCustomLimit,
  className,
}: QoraTransactionsToolbarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "flex flex-col gap-4 border-b border-gray-100 px-5 py-4 sm:px-6 dark:border-gray-800",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg font-semibold text-gray-800 dark:text-white/90">
          {sectionTitle}
        </CardTitle>
        <InputGroup className="h-10 w-full sm:max-w-md">
          <InputGroupAddon align="inline-start">
            <SearchIcon className="size-5 text-gray-400" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={searchPlaceholder}
          />
        </InputGroup>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Dari tanggal" htmlFor="trx-from">
          <input
            id="trx-from"
            type="date"
            className={inputClassName()}
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
          />
        </Field>
        <Field label="Sampai tanggal" htmlFor="trx-to">
          <input
            id="trx-to"
            type="date"
            className={inputClassName()}
            value={to}
            onChange={(e) => onToChange(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={loading} loadingLabel="Memuat…">
          Tampilkan
        </Button>
        {showReset && (
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onReset}
          >
            Reset
          </Button>
        )}
        <div className="flex flex-wrap items-end gap-2 sm:ms-auto">
          <Field label={limitLabel} htmlFor="trx-limit">
            <select
              id="trx-limit"
              className={selectClassName()}
              value={
                customMode ||
                !LIMIT_PRESETS.includes(limit as (typeof LIMIT_PRESETS)[number])
                  ? "custom"
                  : String(limit)
              }
              onChange={(e) => onPresetLimitChange(e.target.value)}
            >
              {LIMIT_PRESETS.map((n) => (
                <option key={n} value={String(n)}>
                  {n} data
                </option>
              ))}
              <option value="custom">Kustom…</option>
            </select>
          </Field>
          {(customMode ||
            !LIMIT_PRESETS.includes(
              limit as (typeof LIMIT_PRESETS)[number],
            )) && (
            <div className="flex items-end gap-2">
              <Field label={customLimitLabel} htmlFor="trx-custom-limit">
                <input
                  id="trx-custom-limit"
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  className={`${inputClassName()} w-28`}
                  value={customLimitInput}
                  onChange={(e) => onCustomLimitInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onApplyCustomLimit();
                    }
                  }}
                />
              </Field>
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={onApplyCustomLimit}
              >
                Terapkan
              </Button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}

export function QoraTransactionsLiveBadge({ connected }: { connected: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
      title={
        connected
          ? "Terhubung ke pembaruan transaksi real-time"
          : "Menghubungkan ke pembaruan real-time…"
      }
    >
      <span
        className={`h-2 w-2 rounded-full ${
          connected ? "bg-emerald-500" : "bg-amber-500"
        }`}
        aria-hidden
      />
      {connected ? "Live" : "Menghubungkan…"}
    </span>
  );
}