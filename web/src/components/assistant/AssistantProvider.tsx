"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getAssistantStatus, streamAssistantChat } from "@/lib/api";
import type { AssistantChatMessage } from "@/lib/types";
import { copy } from "@/lib/copy";
import { inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { AssistantMessageBody } from "@/components/assistant/AssistantMessageBody";
import { Sheet, SheetContent } from "@/components/ui/sheet-base-ui";

type AssistantContextValue = {
  enabled: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  refreshStatus: () => Promise<void>;
};

const AssistantContext = createContext<AssistantContextValue | null>(null);

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error("useAssistant harus di dalam AssistantProvider");
  }
  return ctx;
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const st = await getAssistantStatus();
      setEnabled(st.enabled);
      if (!st.enabled) setOpen(false);
    } catch {
      setEnabled(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getAssistantStatus()
      .then((st) => {
        if (!active) return;
        setEnabled(st.enabled);
        if (!st.enabled) setOpen(false);
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    const onFocus = () => void refreshStatus();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshStatus]);

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const next: AssistantChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);
    try {
      await streamAssistantChat(
        next,
        {
          onDelta: (chunk) => {
            setMessages((prev) => {
              if (prev.length === 0) return prev;
              const copy = [...prev];
              const last = copy[copy.length - 1];
              if (last.role !== "assistant") return prev;
              copy[copy.length - 1] = {
                ...last,
                content: last.content + chunk,
              };
              return copy;
            });
          },
        },
        ac.signal,
      );
    } catch (err) {
      if (ac.signal.aborted) return;
      const msg =
        err instanceof Error ? err.message : "Gagal mendapat jawaban";
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last?.role === "assistant" && last.content === "") {
          copy[copy.length - 1] = { role: "assistant", content: msg };
          return copy;
        }
        return [...copy, { role: "assistant", content: msg }];
      });
    } finally {
      if (abortRef.current === ac) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }

  const a = copy.admin;

  return (
    <AssistantContext.Provider
      value={{ enabled, open, setOpen, refreshStatus }}
    >
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-[min(24rem,92vw)] max-w-md p-0"
        >
          <div className="flex h-full flex-col">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-base font-semibold text-foreground">
                {a.assistantChatTitle}
              </h2>
              <p className="mt-1 text-xs text-muted">{a.assistantChatDisclaimer}</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.length === 0 && (
                <p className="text-sm text-muted">
                  Contoh: &quot;Bagaimana catat pulsa uang masuk?&quot; atau
                  &quot;Bedanya top-up Payzone pusat dan pinjam saldo?&quot;
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={`${i}-${m.role}`}
                  className={
                    m.role === "user"
                      ? "ml-6 rounded-lg bg-brand/15 px-3 py-2 text-sm text-foreground"
                      : "mr-4 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  }
                >
                  {m.role === "assistant" ? (
                    <AssistantMessageBody text={m.content} />
                  ) : (
                    m.content
                  )}
                </div>
              ))}
              {loading &&
                messages[messages.length - 1]?.role === "assistant" &&
                messages[messages.length - 1]?.content === "" && (
                  <p className="text-sm text-muted">Memikirkan jawaban…</p>
                )}
            </div>
            <form
              onSubmit={(e) => void onSend(e)}
              className="border-t border-border p-3"
            >
              <div className="flex gap-2">
                <input
                  className={inputClassName("min-h-10 flex-1")}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={a.assistantChatPlaceholder}
                  disabled={loading}
                  maxLength={4000}
                />
                <Button type="submit" size="sm" disabled={loading || !input.trim()}>
                  Kirim
                </Button>
              </div>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </AssistantContext.Provider>
  );
}