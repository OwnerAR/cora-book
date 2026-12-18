"use client";

import { inputClassName } from "@/components/ui/qora-field";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-label"?: string;
  className?: string;
};

export function SearchInput({
  value,
  onChange,
  placeholder = "Cari…",
  "aria-label": ariaLabel = "Cari",
  className,
}: SearchInputProps) {
  return (
    <div className={`relative flex-1 min-w-[12rem] ${className ?? ""}`}>
      <span
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        aria-hidden
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
      </span>
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={inputClassName("pl-9")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}