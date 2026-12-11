import type { ReactNode } from "react";
import { SearchInput } from "@/components/ui/SearchInput";

type AdminPageToolbarProps = {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  children?: ReactNode;
  className?: string;
};

export function AdminPageToolbar({
  search,
  onSearch,
  placeholder,
  children,
  className = "",
}: AdminPageToolbarProps) {
  return (
    <div
      className={`mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`.trim()}
    >
      <SearchInput
        value={search}
        onChange={onSearch}
        placeholder={placeholder}
        className="min-w-0 sm:max-w-md sm:flex-1"
      />
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}