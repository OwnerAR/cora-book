"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { copy } from "@/lib/copy";
import {
  createAdminUser,
  getAdminUsers,
  getBranches,
  getMe,
  patchAdminUser,
} from "@/lib/api";
import type { Branch, User } from "@/lib/types";

function AdminUsersContent() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [nomorHp, setNomorHp] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("operator");
  const [cabangIds, setCabangIds] = useState<string[]>([]);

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

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (cabangIds.length === 0) {
      setError("Pilih minimal satu cabang");
      return;
    }
    try {
      await createAdminUser({
        nama,
        email,
        nomorHp,
        password,
        role,
        cabangIds,
      });
      setNama("");
      setEmail("");
      setNomorHp("");
      setPassword("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }

  async function toggleActive(u: User) {
    try {
      await patchAdminUser(u.id, { isActive: !u.isActive });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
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

      <form
        onSubmit={onCreate}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <h2 className="text-sm font-semibold">Tambah kasir / operator</h2>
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
        <Field label="Password awal" htmlFor="user-pass" hint={a.userPasswordHint}>
          <input
            id="user-pass"
            type="password"
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
            className={inputClassName()}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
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
        <button
          type="submit"
          className="min-h-11 w-full rounded-lg bg-zinc-900 py-2 text-sm text-white"
        >
          Simpan pengguna
        </button>
      </form>

      <ul className="mt-8 divide-y rounded-xl border border-zinc-200 bg-white">
        {users.map((u) => (
          <li
            key={u.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium text-zinc-900">
                {u.nama}{" "}
                <span className="text-xs font-normal text-zinc-500">
                  ({u.role})
                </span>
              </p>
              <p className="text-sm text-zinc-600">
                {u.email} · {u.nomorHp || "—"} · {u.cabangName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleActive(u)}
              className={`text-sm ${u.isActive ? "text-amber-800" : "text-emerald-700"}`}
            >
              {u.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </li>
        ))}
      </ul>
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