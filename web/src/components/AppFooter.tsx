import { copy } from "@/lib/copy";

type AppFooterProps = {
  compact?: boolean;
};

export function AppFooter({ compact }: AppFooterProps) {
  return (
    <footer
      className={`shrink-0 border-t border-border bg-surface text-center text-xs tracking-wide text-muted ${
        compact ? "py-3" : "py-4"
      }`}
    >
      {copy.footerLine}
    </footer>
  );
}