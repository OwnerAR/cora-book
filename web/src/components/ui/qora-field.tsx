import type { ReactNode } from "react";

const controlClass =
  "mt-1 w-full min-h-11 rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-base text-gray-800 shadow-theme-xs placeholder:text-gray-400 sm:text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30";

export function inputClassName(extra?: string) {
  return extra ? `${controlClass} ${extra}` : controlClass;
}

export function selectClassName(extra?: string) {
  return inputClassName(extra);
}

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
};

export function Field({
  label,
  htmlFor,
  hint,
  optional,
  error,
  children,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-0 text-sm">
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-2 font-medium text-foreground"
      >
        {label}
        {optional && (
          <span className="rounded bg-hover px-1.5 py-0.5 text-xs font-normal text-muted">
            Opsional
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span className="mt-1.5 text-xs leading-snug text-muted">{hint}</span>
      )}
      {error && (
        <span className="mt-1.5 text-xs text-red-700" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-3 border-0 p-0">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}