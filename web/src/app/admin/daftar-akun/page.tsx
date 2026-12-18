"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName, selectClassName } from "@/components/ui/qora-field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { copy } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { AdminListRow } from "@/components/ui/AdminListRow";
import { AdminListStack } from "@/components/ui/AdminListStack";
import { AdminPageToolbar } from "@/components/ui/AdminPageToolbar";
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
  const flash = useFlash();
  const router = useRouter();
  const a = copy.admin;
  const [accounts, setAccounts] = useState<BalanceSourceAdmin[]>([]);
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
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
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
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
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
    try {
      await patchBalanceSource(editRow.id, {
        name: editName.trim(),
        provider: editProvider.trim() || undefined,
      });
      setEditRow(null);
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteBalanceSource(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menghapus");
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
    <AppPage>
      <PageHeader title="Daftar akun" subtitle={a.accountsSubtitle} />

      <AdminPageToolbar
        search={search}
        onSearch={setSearch}
        placeholder={a.searchPlaceholder}
      >
        <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
          + {a.addAccount}
        </Button>
      </AdminPageToolbar>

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

      <AdminListStack>
        {filteredAccounts.map((row) => (
          <AdminListRow
            key={row.id}
            title={row.name}
            meta={
              <>
                {kindLabel(row.kind)}
                {row.provider ? ` · ${row.provider}` : ""}
              </>
            }
            actions={
              <>
                <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(row)}>
                  Ubah
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-700 hover:text-red-600"
                  onClick={() => setDeleteTarget(row)}
                >
                  Hapus
                </Button>
              </>
            }
          />
        ))}
      </AdminListStack>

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
          <Button type="submit" fullWidth loading={saving}>
            Simpan
          </Button>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Hapus akun"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="mb-4 text-sm text-muted">{a.accountDeleteConfirm}</p>
        {deleteTarget && (
          <p className="mb-4 font-medium">{deleteTarget.name}</p>
        )}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={() => setDeleteTarget(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            className="flex-1"
            disabled={saving}
            loading={saving}
            loadingLabel="Menghapus…"
            onClick={() => void onConfirmDelete()}
          >
            Hapus
          </Button>
        </div>
      </Modal>
    </AppPage>
  );
}

export default function AdminDaftarAkunPage() {
  return (
    <AuthGate>
      <AdminDaftarAkunContent />
    </AuthGate>
  );
}