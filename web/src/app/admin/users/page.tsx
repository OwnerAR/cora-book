"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/qora-field";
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
  createAdminUser,
  createInvitation,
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
  const flash = useFlash();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [nomorHp, setNomorHp] = useState("");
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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("operator");
  const [inviteBranchIds, setInviteBranchIds] = useState<string[]>([]);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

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
      flash.showError(e instanceof Error ? e.message : "Gagal memuat");
    }
  }, [router, flash]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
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
    if (cabangIds.length === 0) {
      flash.showError("Pilih minimal satu cabang");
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
      flash.showSuccess(a.userInviteSent);
      setCreateOpen(false);
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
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
      flash.showError("Pilih minimal satu cabang");
      return;
    }
    setSaving(true);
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
      flash.showSuccess("Data pengguna diperbarui");
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  function startToggleConfirm(u: User) {
    setActionUser(null);
    setConfirmToggle(u);
  }

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (inviteBranchIds.length === 0) {
      flash.showError("Pilih minimal satu cabang");
      return;
    }
    setSaving(true);
    setInviteLink(null);
    try {
      const { inviteToken } = await createInvitation({
        email: inviteEmail.trim(),
        role: inviteRole,
        branchIds: inviteBranchIds,
      });
      const link = `${window.location.origin}/undangan/${inviteToken}`;
      setInviteLink(link);
      flash.showSuccess("Undangan dibuat — salin tautan untuk dikirim ke kasir");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal membuat undangan");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmToggle() {
    if (!confirmToggle) return;
    setSaving(true);
    try {
      await patchAdminUser(confirmToggle.id, {
        isActive: !confirmToggle.isActive,
      });
      setConfirmToggle(null);
      flash.showSuccess(
        confirmToggle.isActive ? "Pengguna dinonaktifkan" : "Pengguna diaktifkan",
      );
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;

  return (
    <AppPage>
      <PageHeader title="Pengguna & kasir" subtitle={a.usersSubtitle} />

      <AdminPageToolbar
        search={search}
        onSearch={setSearch}
        placeholder={a.searchPlaceholder}
      >
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => {
            setInviteLink(null);
            setInviteEmail("");
            setInviteRole("operator");
            setInviteBranchIds(branches[0] ? [branches[0].id] : []);
            setInviteOpen(true);
          }}
        >
          Undang kasir
        </Button>
        <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
          + {a.addUser}
        </Button>
      </AdminPageToolbar>

      <FormModal
        open={inviteOpen}
        title="Undang via tautan"
        onClose={() => setInviteOpen(false)}
        onSubmit={onInvite}
        submitting={saving}
        submitLabel="Buat tautan undangan"
      >
        <p className="text-sm text-muted">
          Kasir membuka tautan, membuat password, lalu masuk. Berlaku 7 hari.
        </p>
        <Field label="Email kasir" htmlFor="inv-email">
          <input
            id="inv-email"
            type="email"
            required
            className={inputClassName()}
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
        </Field>
        <Field label="Peran" htmlFor="inv-role">
          <select
            id="inv-role"
            className={selectClassName()}
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
          >
            <option value="operator">Kasir</option>
            <option value="admin">Admin usaha</option>
          </select>
        </Field>
        <Field label="Cabang" htmlFor="inv-branches">
          <select
            id="inv-branches"
            multiple
            className={`${selectClassName()} min-h-24`}
            value={inviteBranchIds}
            onChange={(e) => {
              const opts = Array.from(e.target.selectedOptions).map((o) => o.value);
              setInviteBranchIds(opts);
            }}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        {inviteLink && (
          <Field label="Tautan undangan" htmlFor="inv-link">
            <input
              id="inv-link"
              readOnly
              className={inputClassName()}
              value={inviteLink}
              onFocus={(e) => e.target.select()}
            />
          </Field>
        )}
      </FormModal>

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
        <p className="text-sm text-muted">{a.userInviteHint}</p>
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
            <ul className="space-y-2 rounded-lg border border-border bg-surface p-3">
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

      <AdminListStack>
        {filteredUsers.map((u) => (
          <AdminListRow
            key={u.id}
            title={
              <>
                {u.nama}{" "}
                <span className="text-xs font-normal text-muted">
                  ({u.role})
                  {!u.isActive && " · nonaktif"}
                </span>
              </>
            }
            meta={
              <>
                {u.email} · {u.nomorHp || "—"} · {u.cabangName}
              </>
            }
            actions={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => openActions(u)}
              >
                {a.userActionMenu}
              </Button>
            }
          />
        ))}
      </AdminListStack>

      <Modal
        open={actionUser !== null && !editOpen && confirmToggle === null}
        title="Aksi pengguna"
        onClose={() => setActionUser(null)}
      >
        {actionUser && (
          <div className="flex flex-col gap-2">
            <p className="mb-2 text-sm text-muted">{actionUser.nama}</p>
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
                actionUser.isActive
                  ? "border-amber-200 text-amber-900 dark:border-amber-700 dark:text-amber-200"
                  : ""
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
                className={`${inputClassName()} bg-hover text-muted`}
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
              <ul className="space-y-2 rounded-lg border border-border bg-surface p-3">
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
            <p className="mb-4 text-sm text-muted">
              {confirmToggle.isActive
                ? a.userDeactivateConfirm
                : a.userActivateConfirm}
            </p>
            <p className="mb-4 font-medium text-foreground">{confirmToggle.nama}</p>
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
    </AppPage>
  );
}

export default function AdminUsersPage() {
  return (
    <AuthGate>
      <AdminUsersContent />
    </AuthGate>
  );
}