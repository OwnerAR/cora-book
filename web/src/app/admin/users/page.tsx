"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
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
  const [cabangId, setCabangId] = useState("");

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
      if (b[0] && !cabangId) setCabangId(b[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat");
    }
  }, [router, cabangId]);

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
    try {
      await createAdminUser({
        nama,
        email,
        nomorHp,
        password,
        role,
        cabangId,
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900">Pengguna & kasir</h1>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={onCreate}
        className="mt-6 space-y-3 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <h2 className="text-sm font-semibold">Tambah kasir / operator</h2>
        <input
          placeholder="Nama"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          placeholder="Nomor HP"
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={nomorHp}
          onChange={(e) => setNomorHp(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password (min 8)"
          required
          minLength={8}
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="operator">Kasir / operator</option>
            <option value="admin">Admin</option>
          </select>
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={cabangId}
            onChange={(e) => setCabangId(e.target.value)}
            required
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-zinc-900 py-2 text-sm text-white"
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