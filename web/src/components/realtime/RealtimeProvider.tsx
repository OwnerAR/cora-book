"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { eventsStreamUrl, getNotifications } from "@/lib/api";
import type { User } from "@/lib/types";

export type TransactionStreamEvent = {
  branchId: string;
  action: string;
};

type TransactionListener = (event: TransactionStreamEvent) => void;
type NotificationListener = (unreadCount: number) => void;

type RealtimeContextValue = {
  unreadCount: number;
  connected: boolean;
  setUnreadCount: (count: number) => void;
  subscribeTransactions: (listener: TransactionListener) => () => void;
  subscribeNotifications: (listener: NotificationListener) => () => void;
};

const RealtimeContext = createContext<RealtimeContextValue>({
  unreadCount: 0,
  connected: false,
  setUnreadCount: () => {},
  subscribeTransactions: () => () => {},
  subscribeNotifications: () => () => {},
});

export function useRealtime() {
  return useContext(RealtimeContext);
}

export function RealtimeProvider({
  user,
  children,
}: {
  user: User;
  children: ReactNode;
}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);

  const txListenersRef = useRef<Set<TransactionListener>>(new Set());
  const notifListenersRef = useRef<Set<NotificationListener>>(new Set());

  const subscribeTransactions = useCallback((listener: TransactionListener) => {
    txListenersRef.current.add(listener);
    return () => {
      txListenersRef.current.delete(listener);
    };
  }, []);

  const subscribeNotifications = useCallback(
    (listener: NotificationListener) => {
      notifListenersRef.current.add(listener);
      return () => {
        notifListenersRef.current.delete(listener);
      };
    },
    [],
  );

  useEffect(() => {
    let active = true;
    void getNotifications()
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount);
      })
      .catch(() => {});

    if (typeof EventSource === "undefined") {
      return () => {
        active = false;
      };
    }

    const es = new EventSource(eventsStreamUrl(), { withCredentials: true });

    es.addEventListener("ready", (ev) => {
      if (!active) return;
      setConnected(true);
      try {
        const payload = JSON.parse((ev as MessageEvent<string>).data) as {
          unreadCount?: number;
        };
        if (typeof payload.unreadCount === "number") {
          setUnreadCount(payload.unreadCount);
        }
      } catch {
        // abaikan payload malformed
      }
    });

    es.addEventListener("notifications", (ev) => {
      if (!active) return;
      try {
        const payload = JSON.parse((ev as MessageEvent<string>).data) as {
          unreadCount?: number;
        };
        if (typeof payload.unreadCount === "number") {
          setUnreadCount(payload.unreadCount);
          for (const listener of notifListenersRef.current) {
            listener(payload.unreadCount);
          }
        }
      } catch {
        // abaikan payload malformed
      }
    });

    es.addEventListener("transactions", (ev) => {
      if (!active) return;
      try {
        const payload = JSON.parse(
          (ev as MessageEvent<string>).data,
        ) as TransactionStreamEvent;
        for (const listener of txListenersRef.current) {
          listener(payload);
        }
      } catch {
        // abaikan payload malformed
      }
    });

    es.onopen = () => {
      if (active) setConnected(true);
    };

    es.onerror = () => {
      if (active) setConnected(false);
    };

    return () => {
      active = false;
      es.close();
    };
  }, [user.id, user.cabangId]);

  const value = useMemo(
    () => ({
      unreadCount,
      connected,
      setUnreadCount,
      subscribeTransactions,
      subscribeNotifications,
    }),
    [
      unreadCount,
      connected,
      subscribeTransactions,
      subscribeNotifications,
    ],
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}
