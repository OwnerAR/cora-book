"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FlashToastViewport } from "@/components/flash/FlashToast";

export type FlashVariant = "success" | "error";

export type FlashItem = {
  id: string;
  variant: FlashVariant;
  message: string;
};

type FlashContextValue = {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
};

const FlashContext = createContext<FlashContextValue | null>(null);

const DISMISS_MS = 5000;

export function FlashProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<FlashItem[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (variant: FlashVariant, message: string) => {
      const text = message.trim();
      if (!text) return;
      const id = `flash-${++seq.current}`;
      setItems((prev) => [...prev, { id, variant, message: text }]);
      window.setTimeout(() => dismiss(id), DISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      showSuccess: (message: string) => push("success", message),
      showError: (message: string) => push("error", message),
    }),
    [push],
  );

  return (
    <FlashContext.Provider value={value}>
      {children}
      <FlashToastViewport items={items} onDismiss={dismiss} />
    </FlashContext.Provider>
  );
}

export function useFlash(): FlashContextValue {
  const ctx = useContext(FlashContext);
  if (!ctx) {
    throw new Error("useFlash harus dipakai di dalam FlashProvider");
  }
  return ctx;
}