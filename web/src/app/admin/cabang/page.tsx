"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { btnPrimary } from "@/lib/uiClasses";
import { filterByQuery } from "@/lib/filterByQuery";
import {
  createBranch,
  deleteBranch,
  getBranches,
  getMe,
  patchBranch,
} from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { Branch } from "@/lib/types";

function AdminCabangContent() {
  const router = useRouter();
  const a = copy.admin;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const b = await getBranches();
    setBranches(b);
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
    setError(null);
    setSaving(true);
    try {
      await createBranch(name.trim());
      setName("");
      setCreateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editBranch) return;
    setError(null);
    setSaving(true);
    try {
      await patchBranch(editBranch.id, editName.trim());
      setEditBranch(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    setSaving(true);
    try {
      await deleteBranch(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(b: Branch) {
    setEditBranch(b);
    setEditName(b.name);
  }

  const filteredBranches = useMemo(
    () => filterByQuery(branches, search, (b) => [b.name]),
    [branches, search],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Cabang" subtitle={a.branchesSubtitle} />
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
          + {a.addBranch}
        </button>
      </div>

      <FormModal
        open={createOpen}
        title="Tambah cabang"
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreate}
        submitting={saving}
      >
        <Field label="Nama cabang baru" htmlFor="branch-name" hint={a.branchNameHint}>
          <input
            id="branch-name"
            required
            className={inputClassName()}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Cabang Baru"
          />
        </Field>
      </FormModal>

      <ul className="mt-8 divide-y rounded-xl border border-zinc-200 bg-white">
        {filteredBranches.map((b) => (
          <li
            key={b.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="font-medium text-zinc-900">{b.name}</p>
            <div className="flex gap-3 text-sm">
              <button
                type="button"
                className="text-zinc-700 hover:underline"
                onClick={() => openEdit(b)}
              >
                Ubah
              </button>
              <button
                type="button"
                className="text-red-700 hover:underline"
                onClick={() => setDeleteTarget(b)}
              >
                Hapus
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal
        open={editBranch !== null}
        title="Ubah cabang"
        onClose={() => setEditBranch(null)}
      >
        <form onSubmit={onSaveEdit} className="flex flex-col gap-3">
          <Field label="Nama cabang" htmlFor="edit-branch-name" hint={a.branchNameHint}>
            <input
              id="edit-branch-name"
              required
              className={inputClassName()}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </Field>
          <button
            type="submit"
            disabled={saving}
            className={btnPrimary}
          >
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Hapus cabang"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-sm text-zinc-600 mb-4">{a.branchDeleteConfirm}</p>
        {deleteTarget && (
          <p className="mb-4 font-medium text-zinc-900">{deleteTarget.name}</p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-11 flex-1 rounded-lg border border-zinc-300 py-2 text-sm"
            onClick={() => setDeleteTarget(null)}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            className="min-h-11 flex-1 rounded-lg bg-red-700 py-2 text-sm text-white disabled:opacity-60"
            onClick={() => void onConfirmDelete()}
          >
            {saving ? "Menghapus…" : "Hapus"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminCabangPage() {
  return (
    <AuthGate>
      <AdminCabangContent />
    </AuthGate>
  );
}