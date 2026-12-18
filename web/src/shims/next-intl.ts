import type { ReactNode } from "react";
import messages from "@/messages/en.json";

type Dict = Record<string, unknown>;

function resolve(dict: Dict, key: string): string {
  const parts = key.split(".");
  let cur: unknown = dict;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return key;
    cur = (cur as Dict)[p];
  }
  return typeof cur === "string" ? cur : key;
}

export function useTranslations(namespace?: string) {
  const base =
    namespace && namespace in messages
      ? (messages as Dict)[namespace]
      : messages;
  const dict = (typeof base === "object" && base !== null ? base : {}) as Dict;
  return (key: string, values?: Record<string, string | number>) => {
    let s = resolve(dict, key);
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        s = s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return s;
  };
}

export function useLocale() {
  return "id";
}

export function NextIntlClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}