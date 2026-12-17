"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { AdminListEmpty, AdminListStack } from "@/components/ui/AdminListStack";
import { useFlash } from "@/components/flash/FlashProvider";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { NotificationItem } from "@/lib/types";

function NotificationContent() {
  const flash = useFlash();
  const { subscribeNotifications, setUnreadCount: setGlobalUnreadCount } =
    useRealtime();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadNotifications = useCallback(
    async (isActive: () => boolean) => {
      const result = await getNotifications();
      if (!isActive()) return;
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setGlobalUnreadCount(result.unreadCount);
    },
    [setGlobalUnreadCount],
  );

  useAsyncMount(async (isActive) => {
    try {
      await loadNotifications(isActive);
    } catch (error) {
      if (isActive()) {
        flash.showError(error instanceof Error ? error.message : "Gagal memuat notifikasi");
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [flash, loadNotifications]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeNotifications(() => {
      void loadNotifications(() => active).catch(() => {});
    });
    const interval = window.setInterval(() => {
      void loadNotifications(() => active).catch((error: unknown) => {
        if (active) {
          flash.showError(error instanceof Error ? error.message : "Gagal memuat notifikasi");
        }
      });
    }, 30_000);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [flash, loadNotifications, subscribeNotifications]);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function openNotification(notification: NotificationItem) {
    setExpandedId(notification.id);
    if (!notification.readAt) {
      setSaving(true);
      try {
        await markNotificationRead(notification.id);
        await loadNotifications(() => true);
      } catch (error) {
        flash.showError(
          error instanceof Error ? error.message : "Gagal memperbarui notifikasi",
        );
      } finally {
        setSaving(false);
      }
    }
  }

  async function markAllRead() {
    setSaving(true);
    try {
      await markAllNotificationsRead();
      await loadNotifications(() => true);
    } catch (error) {
      flash.showError(error instanceof Error ? error.message : "Gagal memperbarui notifikasi");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppPage>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Notifikasi"
          subtitle={
            unreadCount > 0
              ? `${unreadCount} notifikasi belum dibaca`
              : "Semua pemberitahuan akun Anda."
          }
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={saving || unreadCount === 0}
          onClick={markAllRead}
        >
          Tandai semua dibaca
        </Button>
      </div>

      <AdminListStack>
        {loading && <AdminListEmpty>Memuat notifikasi…</AdminListEmpty>}
        {!loading && notifications.length === 0 && (
          <AdminListEmpty>Belum ada notifikasi.</AdminListEmpty>
        )}
        {notifications.map((notification) => (
          <li key={notification.id}>
            <button
              type="button"
              className={`w-full rounded-xl border p-4 text-left transition hover:bg-hover ${
                expandedId === notification.id
                  ? "border-brand ring-1 ring-brand/30"
                  : notification.readAt
                    ? "border-border bg-surface"
                    : "border-brand/40 bg-brand/5"
              }`}
              onClick={() => void openNotification(notification)}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold text-foreground">
                    {notification.title}
                    {!notification.readAt && (
                      <span
                        className="ml-2 inline-block h-2 w-2 rounded-full bg-brand align-middle"
                        aria-label="Belum dibaca"
                      />
                    )}
                  </h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
                    {notification.message}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                    <time dateTime={notification.createdAt}>
                      {new Date(notification.createdAt).toLocaleString("id-ID")}
                    </time>
                    {notification.transactionId && (
                      <Link
                        href={`/transaksi?txId=${encodeURIComponent(notification.transactionId)}`}
                        className="font-medium text-brand hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Lihat transaksi
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </button>
          </li>
        ))}
      </AdminListStack>
    </AppPage>
  );
}

export default function NotificationsPage() {
  return (
    <AuthGate>
      <NotificationContent />
    </AuthGate>
  );
}
