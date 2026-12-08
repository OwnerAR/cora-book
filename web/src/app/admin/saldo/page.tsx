"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import {
  formatRupiah,
  getAdminBalanceSources,
  getMe,
  patchOpeningBalance,
  setTargetBalance,
} from "@/lib/api";
import type { BalanceSourceAdmin } from "@/lib/types";

function AdminSaldoContent() {
  const router = useRouter();
  const [sources, setSources] = useState<BalanceSourceAdmin[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [openingById, setOpeningById] = useState<Record<string, string>>({});
  const [targetById, setTargetById] = useState<Record<string, string>>({});
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const list = await getAdminBalanceSources();
    setSources(list);
    const opening: Record<string, string> = {};
    const target: Record<string, string> = {};
    for (const s of list) {
      opening[s.id] = s.openingBalance;
      target[s.id] = s.currentBalance;
    }
    setOpeningById(opening);
    setTargetById(target);
  }, [router]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  async function saveOpening(id: string) {
    setError(null);
    setOk(null);
    try {
      await patchOpeningBalance(id, openingById[id] ?? "0");
      setOk("Saldo awal disimpan");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }

  async function saveTarget(id: string) {
    setError(null);
    setOk(null);
    try {
      await setTargetBalance(id, targetById[id] ?? "0", noteById[id]);
      setOk("Saldo disesuaikan");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyesuaikan");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900">Kelola saldo sumber</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Set saldo awal atau sesuaikan saldo ke nominal pasti (admin).
      </p>
      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {ok && (
        <p className="mt-3 text-sm text-emerald-700" role="status">
          {ok}
        </p>
      )}
      <ul className="mt-6 space-y-4">
        {sources.map((s) => (
          <li
            key={s.id}
            className="rounded-xl border border-zinc-200 bg-white p-4"
          >
            <p className="font-medium text-zinc-900">{s.name}</p>
            <p className="text-sm text-zinc-500">
              {s.kind} · Saldo sekarang {formatRupiah(s.currentBalance)}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="text-zinc-600">Saldo awal</span>
                <input
                  type="number"
                  className="mt-1 w-full rounded-lg border px-3 py-2"
                  value={openingById[s.id] ?? ""}
                  onChange={(e) =>
                    setOpeningById((m) => ({ ...m, [s.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  onClick={() => void saveOpening(s.id)}
                  className="mt-2 text-sm text-zinc-800 underline"
                >
                  Simpan saldo awal
                </button>
              </label>
              <label className="text-sm">
                <span className="text-zinc-600">Saldo target (sekarang)</span>
                <input
                  type="number"
                  className="mt-1 w-full rounded-lg border px-3 py-2"
                  value={targetById[s.id] ?? ""}
                  onChange={(e) =>
                    setTargetById((m) => ({ ...m, [s.id]: e.target.value }))
                  }
                />
                <input
                  placeholder="Catatan (opsional)"
                  className="mt-2 w-full rounded-lg border px-3 py-2 text-sm"
                  value={noteById[s.id] ?? ""}
                  onChange={(e) =>
                    setNoteById((m) => ({ ...m, [s.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  onClick={() => void saveTarget(s.id)}
                  className="mt-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  Sesuaikan saldo
                </button>
              </label>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminSaldoPage() {
  return (
    <AuthGate>
      <AdminSaldoContent />
    </AuthGate>
  );
}