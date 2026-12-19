"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { useNotificationsFeed } from "@/hooks/useNotificationsFeed";
import { Button as TaButton } from "@/components/ui/ta-button";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BellIcon, XIcon } from "@/icons";
import { cn } from "@/utils";
import type { NotificationItem } from "@/lib/types";

function formatNotificationTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function QoraNotificationBell() {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const {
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
  } = useNotificationsFeed({ dropdownOpen });

  useEffect(() => {
    if (dropdownOpen) void load();
  }, [dropdownOpen, load]);

  function handleItemClick(n: NotificationItem) {
    setDropdownOpen(false);
    void openItem(n);
  }

  function goToTransaction(txId: string) {
    closeDetail();
    setDropdownOpen(false);
    router.push(`/transaksi?txId=${encodeURIComponent(txId)}`);
  }

  return (
    <>
      <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
        <DropdownMenuTrigger
          render={
            <TaButton
              variant="outline"
              size="icon-lg"
              className="relative text-gray-500 dark:text-gray-400"
              aria-label={
                unreadCount > 0
                  ? `Notifikasi (${unreadCount} belum dibaca)`
                  : "Notifikasi"
              }
            >
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 z-10 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-red-600 px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-gray-900">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
              <BellIcon className="size-auto!" />
            </TaButton>
          }
        />

        <DropdownMenuContent
          align="end"
          sideOffset={12}
          className="w-87.5 overflow-hidden p-3 sm:w-90.25 dark:bg-[#1E2635]"
        >
          <div className="flex items-center justify-between pb-3">
            <h5 className="text-title-sm font-semibold text-gray-800 dark:text-gray-200">
              Notifikasi
              {unreadCount > 0 && (
                <span className="ms-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                  ({unreadCount} belum dibaca)
                </span>
              )}
            </h5>
            <TaButton
              variant="ghost"
              size="icon-xs"
              onClick={() => setDropdownOpen(false)}
              aria-label="Tutup daftar notifikasi"
            >
              <XIcon className="size-5" />
            </TaButton>
          </div>

          <DropdownMenuSeparator className="my-0" />

          <ScrollArea className="h-96">
            <div className="flex flex-col pe-2">
              {loading && (
                <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  Memuat…
                </p>
              )}
              {!loading && notifications.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  Belum ada notifikasi.
                </p>
              )}
              {!loading &&
                notifications.map((n) => (
                  <Fragment key={n.id}>
                    <DropdownMenuItem
                      className={cn(
                        "flex cursor-pointer flex-col items-start gap-1 rounded-lg p-3 hover:bg-gray-100 dark:hover:bg-white/5",
                        !n.readAt && "bg-brand-50/50 dark:bg-brand-500/5",
                      )}
                      onClick={() => handleItemClick(n)}
                    >
                      <span className="flex w-full items-start gap-2 text-start">
                        <span className="flex-1 text-sm font-medium text-gray-800 dark:text-white/90">
                          {n.title}
                        </span>
                        {!n.readAt && (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500"
                            aria-hidden
                          />
                        )}
                      </span>
                      <span className="line-clamp-2 w-full text-start text-xs text-gray-500 dark:text-gray-400">
                        {n.message}
                      </span>
                      <time
                        className="text-xs text-gray-400 dark:text-gray-500"
                        dateTime={n.createdAt}
                      >
                        {formatNotificationTime(n.createdAt)}
                      </time>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-0.5 bg-gray-100 last-of-type:hidden dark:bg-gray-700" />
                  </Fragment>
                ))}
            </div>
          </ScrollArea>

          <div className="mt-3 flex flex-col gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              fullWidth
              disabled={saving || unreadCount === 0}
              onClick={() => void markAllRead()}
            >
              Tandai semua dibaca
            </Button>
            <TaButton
              variant="outline"
              size="default"
              nativeButton={false}
              render={<Link href="/notifikasi" />}
              className="w-full"
              onClick={() => setDropdownOpen(false)}
            >
              Lihat semua
            </TaButton>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={detailOpen}
        onOpenChange={(open) => {
          setDetailOpen(open);
          if (!open) closeDetail();
        }}
      >
        <DialogContent showCloseButton>
          {detailItem && (
            <>
              <DialogHeader>
                <DialogTitle>{detailItem.title}</DialogTitle>
                <DialogDescription>
                  {formatNotificationTime(detailItem.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <p className="whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                {detailItem.message}
              </p>
              <DialogFooter className="border-t border-gray-200 pt-4 dark:border-gray-800">
                {detailItem.transactionId && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => goToTransaction(detailItem.transactionId!)}
                  >
                    Lihat transaksi
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={closeDetail}
                >
                  Tutup
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}