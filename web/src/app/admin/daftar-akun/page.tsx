"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName, selectClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { btnPrimary } from "@/lib/uiClasses";
import { filterByQuery } from "@/lib/filterByQuery";
import {
  createBalanceSource,
  deleteBalanceSource,
  getAdminBalanceSources,
  getMe,
  patchBalanceSource,
} from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { BalanceSourceAdmin } from "@/lib/types";

const kinds = [
  { value: "cash", label: "Kas" },
  { value: "ppob", label: "PPOB" },
  { value: "bank", label: "Rekening" },
  { value: "agent", label: "Agen (Lakupandai)" },
];

function kindLabel(k: string) {
  return kinds.find((x) => x.value === k)?.label ?? k;
}

function AdminDaftarAkunContent() {
  const router = useRouter();
  const a = copy.admin;
  const [accounts, setAccounts] = useState<BalanceSourceAdmin[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("cash");
  const [provider, setProvider] = useState("");
  const [editRow, setEditRow] = useState<BalanceSourceAdmin | null>(null);
  const [editName, setEditName] = useState("");
  const [editProvider, setEditProvider] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BalanceSourceAdmin | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    setAccounts(await getAdminBalanceSources());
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

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createBalanceSource({
        name: name.trim(),
        kind,
        provider: provider.trim() || undefined,
      });
      setName("");
      setProvider("");
      setCreateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(row: BalanceSourceAdmin) {
    setEditRow(row);
    setEditName(row.name);
    setEditProvider(row.provider ?? "");
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editRow) return;
    setSaving(true);
    setError(null);
    try {
      await patchBalanceSource(editRow.id, {
        name: editName.trim(),
        provider: editProvider.trim() || undefined,
      });
      setEditRow(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      await deleteBalanceSource(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
    } finally {
      setSaving(false);
    }
  }

  const filteredAccounts = useMemo(
    () =>
      filterByQuery(accounts, search, (row) => [
        row.name,
        row.kind,
        row.provider,
      ]),
    [accounts, search],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Daftar akun" subtitle={a.accountsSubtitle} />
      {error && (
        <div className="mt-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder={a.searchPlaceholder} />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className={btnPrimary}
        >
          + {a.addAccount}
        </button>
      </div>

      <FormModal
        open={createOpen}
        title="Tambah akun"
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreate}
        submitting={saving}
      >
        <Field label="Nama akun" htmlFor="acc-name" hint={a.accountKindHint}>
          <input
            id="acc-name"
            required
            className={inputClassName()}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rekening BCA"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Jenis" htmlFor="acc-kind">
            <select
              id="acc-kind"
              className={selectClassName()}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {kinds.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Provider (opsional)" htmlFor="acc-provider" optional>
            <input
              id="acc-provider"
              className={inputClassName()}
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="payzone / lakupandai"
            />
          </Field>
        </div>
      </FormModal>

      <ul className="mt-8 divide-y rounded-xl border border-zinc-200 bg-white">
        {filteredAccounts.map((row) => (
          <li
            key={row.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium text-zinc-900">{row.name}</p>
              <p className="text-sm text-zinc-600">
                {kindLabel(row.kind)}
                {row.provider ? ` · ${row.provider}` : ""}
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <button
                type="button"
                className="text-zinc-700 hover:underline"
                onClick={() => openEdit(row)}
              >
                Ubah
              </button>
              <button
                type="button"
                className="text-red-700 hover:underline"
                onClick={() => setDeleteTarget(row)}
              >
                Hapus
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal
        open={editRow !== null}
        title="Ubah akun"
        onClose={() => setEditRow(null)}
      >
        <form onSubmit={onSaveEdit} className="flex flex-col gap-3">
          <Field label="Nama akun" htmlFor="edit-acc-name">
            <input
              id="edit-acc-name"
              required
              className={inputClassName()}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </Field>
          <Field label="Provider (opsional)" htmlFor="edit-acc-provider" optional>
            <input
              id="edit-acc-provider"
              className={inputClassName()}
              value={editProvider}
              onChange={(e) => setEditProvider(e.target.value)}
            />
          </Field>
          <button
            type="submit"
            disabled={saving}
            className={btnPrimary}
          >
            Simpan
          </button>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Hapus akun"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="mb-4 text-sm text-zinc-600">{a.accountDeleteConfirm}</p>
        {deleteTarget && (
          <p className="mb-4 font-medium">{deleteTarget.name}</p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-11 flex-1 rounded-lg border py-2 text-sm"
            onClick={() => setDeleteTarget(null)}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            className="min-h-11 flex-1 rounded-lg bg-red-700 py-2 text-sm text-white"
            onClick={() => void onConfirmDelete()}
          >
            Hapus
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminDaftarAkunPage() {
  return (
    <AuthGate>
      <AdminDaftarAkunContent />
    </AuthGate>
  );
}