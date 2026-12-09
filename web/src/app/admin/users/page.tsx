"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { filterByQuery } from "@/lib/filterByQuery";
import {
  createAdminUser,
  getAdminUsers,
  getBranches,
  getMe,
  patchAdminUser,
} from "@/lib/api";
import type { Branch, User } from "@/lib/types";

function branchIdsOf(u: User): string[] {
  if (u.cabangIds && u.cabangIds.length > 0) return u.cabangIds;
  return u.cabangId ? [u.cabangId] : [];
}

function AdminUsersContent() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [nomorHp, setNomorHp] = useState("");
  const [success, setSuccess] = useState<string | null>(null);
  const [role, setRole] = useState("operator");
  const [cabangIds, setCabangIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [actionUser, setActionUser] = useState<User | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<User | null>(null);

  const [editNama, setEditNama] = useState("");
  const [editHp, setEditHp] = useState("");
  const [editRole, setEditRole] = useState("operator");
  const [editCabangIds, setEditCabangIds] = useState<string[]>([]);
  const [editPassword, setEditPassword] = useState("");

  const load = useCallback(async () => {
    try {
      const me = await getMe();
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const [u, b] = await Promise.all([getAdminUsers(), getBranches()]);
      setUsers(u);
      setBranches(b);
      setCabangIds((prev) => (prev.length === 0 && b[0] ? [b[0].id] : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat");
    }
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

  const filteredUsers = useMemo(
    () =>
      filterByQuery(users, search, (u) => [u.nama, u.email, u.cabangName]),
    [users, search],
  );

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    if (cabangIds.length === 0) {
      setError("Pilih minimal satu cabang");
      setSaving(false);
      return;
    }
    try {
      await createAdminUser({
        nama,
        email,
        nomorHp,
        role,
        cabangIds,
      });
      setNama("");
      setEmail("");
      setNomorHp("");
      setSuccess(a.userInviteSent);
      setCreateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  function openActions(u: User) {
    setActionUser(u);
  }

  function startEdit(u: User) {
    setActionUser(null);
    setEditNama(u.nama);
    setEditHp(u.nomorHp ?? "");
    setEditRole(u.role);
    setEditCabangIds(branchIdsOf(u));
    setEditPassword("");
    setEditOpen(true);
    setActionUser(u);
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!actionUser) return;
    if (editCabangIds.length === 0) {
      setError("Pilih minimal satu cabang");
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await patchAdminUser(actionUser.id, {
        nama: editNama.trim(),
        nomorHp: editHp.trim(),
        role: editRole,
        cabangIds: editCabangIds,
        ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
      });
      setEditOpen(false);
      setActionUser(null);
      setSuccess("Data pengguna diperbarui");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  function startToggleConfirm(u: User) {
    setActionUser(null);
    setConfirmToggle(u);
  }

  async function onConfirmToggle() {
    if (!confirmToggle) return;
    setSaving(true);
    setError(null);
    try {
      await patchAdminUser(confirmToggle.id, {
        isActive: !confirmToggle.isActive,
      });
      setConfirmToggle(null);
      setSuccess(
        confirmToggle.isActive ? "Pengguna dinonaktifkan" : "Pengguna diaktifkan",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Pengguna & kasir" subtitle={a.usersSubtitle} />
      {error && (
        <div className="mt-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {success && (
        <div className="mt-2">
          <Alert variant="success">{success}</Alert>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder={a.searchPlaceholder} />
        <Button type="button" onClick={() => setCreateOpen(true)}>
          + {a.addUser}
        </Button>
      </div>

      <FormModal
        open={createOpen}
        title="Tambah kasir / operator"
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreate}
        submitting={saving}
      >
        <Field label="Nama lengkap" htmlFor="user-nama" hint="Nama tampilan di aplikasi.">
          <input
            id="user-nama"
            required
            placeholder={a.userNamePlaceholder}
            className={inputClassName()}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
        </Field>
        <Field label="Email login" htmlFor="user-email" hint="Dipakai saat masuk aplikasi.">
          <input
            id="user-email"
            type="email"
            required
            placeholder={a.userEmailPlaceholder}
            className={inputClassName()}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field
          label="Nomor HP"
          htmlFor="user-hp"
          optional
          hint="Untuk kontak — opsional."
        >
          <input
            id="user-hp"
            placeholder={a.userHpPlaceholder}
            className={inputClassName()}
            value={nomorHp}
            onChange={(e) => setNomorHp(e.target.value)}
          />
        </Field>
        <p className="text-sm text-zinc-600">{a.userInviteHint}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Peran" htmlFor="user-role" hint="Kasir hanya catat transaksi.">
            <select
              id="user-role"
              className={selectClassName()}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="operator">Kasir / operator</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <Field label="Cabang" htmlFor="user-branch-0" hint={a.userBranchesHint}>
            <ul className="space-y-2 rounded-lg border border-zinc-200 p-3">
              {branches.map((b) => (
                <li key={b.id}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={cabangIds.includes(b.id)}
                      onChange={() => {
                        setCabangIds((prev) =>
                          prev.includes(b.id)
                            ? prev.filter((x) => x !== b.id)
                            : [...prev, b.id],
                        );
                      }}
                    />
                    {b.name}
                  </label>
                </li>
              ))}
            </ul>
          </Field>
        </div>
      </FormModal>

      <ul className="mt-8 divide-y rounded-xl border border-zinc-200 bg-white">
        {filteredUsers.map((u) => (
          <li
            key={u.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium text-zinc-900">
                {u.nama}{" "}
                <span className="text-xs font-normal text-zinc-500">
                  ({u.role})
                  {!u.isActive && " · nonaktif"}
                </span>
              </p>
              <p className="text-sm text-zinc-600">
                {u.email} · {u.nomorHp || "—"} · {u.cabangName}
              </p>
            </div>
            <Button type="button" variant="ghost" onClick={() => openActions(u)}>
              {a.userActionMenu}
            </Button>
          </li>
        ))}
      </ul>

      <Modal
        open={actionUser !== null && !editOpen && confirmToggle === null}
        title="Aksi pengguna"
        onClose={() => setActionUser(null)}
      >
        {actionUser && (
          <div className="flex flex-col gap-2">
            <p className="mb-2 text-sm text-zinc-600">{actionUser.nama}</p>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-start text-left"
              onClick={() => startEdit(actionUser)}
            >
              Ubah data
            </Button>
            <Button
              type="button"
              variant={actionUser.isActive ? "secondary" : "primary"}
              className={`w-full justify-start text-left ${
                actionUser.isActive ? "border-amber-200 text-amber-900" : ""
              }`}
              onClick={() => startToggleConfirm(actionUser)}
            >
              {actionUser.isActive ? "Nonaktifkan" : "Aktifkan"}
            </Button>
          </div>
        )}
      </Modal>

      <FormModal
        open={editOpen && actionUser !== null}
        title={a.userEditTitle}
        onClose={() => {
          setEditOpen(false);
          setActionUser(null);
        }}
        onSubmit={onSaveEdit}
        submitting={saving}
      >
        {actionUser && (
          <>
            <Field label="Email login" htmlFor="edit-email">
              <input
                id="edit-email"
                readOnly
                className={`${inputClassName()} bg-zinc-50 text-zinc-600`}
                value={actionUser.email}
              />
            </Field>
            <Field label="Nama lengkap" htmlFor="edit-nama">
              <input
                id="edit-nama"
                required
                className={inputClassName()}
                value={editNama}
                onChange={(e) => setEditNama(e.target.value)}
              />
            </Field>
            <Field label="Nomor HP" htmlFor="edit-hp" optional>
              <input
                id="edit-hp"
                className={inputClassName()}
                value={editHp}
                onChange={(e) => setEditHp(e.target.value)}
              />
            </Field>
            <Field label="Peran" htmlFor="edit-role">
              <select
                id="edit-role"
                className={selectClassName()}
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
              >
                <option value="operator">Kasir / operator</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Cabang" htmlFor="edit-branch">
              <ul className="space-y-2 rounded-lg border border-zinc-200 p-3">
                {branches.map((b) => (
                  <li key={b.id}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={editCabangIds.includes(b.id)}
                        onChange={() => {
                          setEditCabangIds((prev) =>
                            prev.includes(b.id)
                              ? prev.filter((x) => x !== b.id)
                              : [...prev, b.id],
                          );
                        }}
                      />
                      {b.name}
                    </label>
                  </li>
                ))}
              </ul>
            </Field>
            <Field
              label="Password baru"
              htmlFor="edit-password"
              optional
              hint={a.userNewPasswordHint}
            >
              <input
                id="edit-password"
                type="password"
                minLength={8}
                className={inputClassName()}
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
              />
            </Field>
          </>
        )}
      </FormModal>

      <Modal
        open={confirmToggle !== null}
        title={confirmToggle?.isActive ? "Nonaktifkan pengguna" : "Aktifkan pengguna"}
        onClose={() => setConfirmToggle(null)}
      >
        {confirmToggle && (
          <>
            <p className="mb-4 text-sm text-zinc-600">
              {confirmToggle.isActive
                ? a.userDeactivateConfirm
                : a.userActivateConfirm}
            </p>
            <p className="mb-4 font-medium text-zinc-900">{confirmToggle.nama}</p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setConfirmToggle(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant={confirmToggle.isActive ? "danger" : "primary"}
                className="flex-1"
                loading={saving}
                onClick={() => void onConfirmToggle()}
              >
                {confirmToggle.isActive ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <AuthGate>
      <AdminUsersContent />
    </AuthGate>
  );
}