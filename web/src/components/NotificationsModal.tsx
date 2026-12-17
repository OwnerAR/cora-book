"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import type { NotificationItem } from "@/lib/types";

type NotificationsModalProps = {
  open: boolean;
  onClose: () => void;
};

export function NotificationsModal({ open, onClose }: NotificationsModalProps) {
  const flash = useFlash();
  const router = useRouter();
  const { setUnreadCount } = useRealtime();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCountLocal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getNotifications();
      setNotifications(result.notifications);
      setUnreadCountLocal(result.unreadCount);
      setUnreadCount(result.unreadCount);
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memuat notifikasi");
    } finally {
      setLoading(false);
    }
  }, [flash, setUnreadCount]);

  useEffect(() => {
    if (!open) {
      setSelectedId(null);
      return;
    }
    void load();
  }, [open, load]);

  const selected = notifications.find((n) => n.id === selectedId) ?? null;

  const subtitle =
    unreadCount > 0
      ? `${unreadCount} belum dibaca`
      : "Pemberitahuan akun Anda";

  async function openItem(n: NotificationItem) {
    setSelectedId(n.id);
    if (!n.readAt) {
      try {
        await markNotificationRead(n.id);
        await load();
      } catch (e) {
        flash.showError(
          e instanceof Error ? e.message : "Gagal menandai notifikasi",
        );
      }
    }
  }

  async function markAllRead() {
    setSaving(true);
    try {
      await markAllNotificationsRead();
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  function goToTransaction(txId: string) {
    onClose();
    router.push(`/transaksi?txId=${encodeURIComponent(txId)}`);
  }

  return (
    <Modal open={open} title="Notifikasi" size="wide" onClose={onClose}>
      <p className="mb-4 text-sm text-muted">{subtitle}</p>

      {unreadCount > 0 && (
        <div className="mb-4 rounded-lg bg-hover px-3 py-2 text-sm text-foreground">
          Ada {unreadCount} notifikasi yang belum Anda baca.
        </div>
      )}

      <div className="grid min-h-[16rem] gap-4 md:grid-cols-2">
        <ul className="max-h-80 space-y-2 overflow-y-auto md:border-r md:border-border md:pr-4">
          {loading && (
            <li className="py-6 text-center text-sm text-muted">Memuat…</li>
          )}
          {!loading && notifications.length === 0 && (
            <li className="py-6 text-center text-sm text-muted">
              Belum ada notifikasi.
            </li>
          )}
          {notifications.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={`w-full rounded-lg border p-3 text-left text-sm transition hover:bg-hover ${
                  selectedId === n.id
                    ? "border-brand bg-brand/5"
                    : n.readAt
                      ? "border-border bg-surface"
                      : "border-brand/40 bg-brand/5"
                }`}
                onClick={() => void openItem(n)}
              >
                <span className="font-medium text-foreground">{n.title}</span>
                {!n.readAt && (
                  <span
                    className="ml-2 inline-block h-2 w-2 rounded-full bg-brand align-middle"
                    aria-hidden
                  />
                )}
                <span className="mt-1 block line-clamp-2 text-muted">
                  {n.message}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="min-h-[8rem] text-sm">
          {!selected && (
            <p className="py-8 text-center text-muted">
              Pilih notifikasi untuk melihat detail.
            </p>
          )}
          {selected && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-foreground">
                {selected.title}
              </h3>
              <p className="whitespace-pre-wrap text-muted">{selected.message}</p>
              <time className="block text-xs text-muted" dateTime={selected.createdAt}>
                {new Date(selected.createdAt).toLocaleString("id-ID")}
              </time>
              {selected.transactionId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => goToTransaction(selected.transactionId!)}
                >
                  Lihat transaksi
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/notifikasi"
          className="text-center text-sm font-medium text-brand hover:underline sm:text-left"
          onClick={onClose}
        >
          Lihat semua
        </Link>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={saving || unreadCount === 0}
            onClick={() => void markAllRead()}
          >
            Tandai semua dibaca
          </Button>
          <Button type="button" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}