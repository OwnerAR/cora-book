"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFlash } from "@/components/flash/FlashProvider";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import type { NotificationItem } from "@/lib/types";

export function useNotificationsFeed(options?: { dropdownOpen?: boolean }) {
  const flash = useFlash();
  const { unreadCount, setUnreadCount, subscribeNotifications } =
    useRealtime();
  const dropdownOpen = options?.dropdownOpen ?? false;
  const dropdownOpenRef = useRef(dropdownOpen);
  dropdownOpenRef.current = dropdownOpen;

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailItem, setDetailItem] = useState<NotificationItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      if (!silent) setLoading(true);
      try {
        const result = await getNotifications();
        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
      } catch (e) {
        if (!silent) {
          flash.showError(
            e instanceof Error ? e.message : "Gagal memuat notifikasi",
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [flash, setUnreadCount],
  );

  useEffect(() => {
    const unsubscribe = subscribeNotifications(() => {
      void load({ silent: !dropdownOpenRef.current });
    });
    return unsubscribe;
  }, [subscribeNotifications, load]);

  async function openItem(n: NotificationItem) {
    setDetailItem(n);
    setDetailOpen(true);
    if (!n.readAt) {
      try {
        await markNotificationRead(n.id);
        const result = await getNotifications();
        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
        setDetailItem(
          result.notifications.find((x) => x.id === n.id) ?? {
            ...n,
            readAt: new Date().toISOString(),
          },
        );
      } catch (e) {
        flash.showError(
          e instanceof Error ? e.message : "Gagal menandai notifikasi",
        );
      }
    }
  }

  function closeDetail() {
    setDetailOpen(false);
    setDetailItem(null);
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

  return {
    notifications,
    unreadCount,
    loading,
    saving,
    detailItem,
    detailOpen,
    setDetailOpen,
    load,
    openItem,
    closeDetail,
    markAllRead,
  };
}