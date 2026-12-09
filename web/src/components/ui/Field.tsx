import type { ReactNode } from "react";

const controlClass =
  "mt-1 w-full min-h-11 rounded-lg border border-zinc-300 px-3 py-2.5 text-base sm:text-sm";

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
        className="flex items-center gap-2 text-zinc-800 font-medium"
      >
        {label}
        {optional && (
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-normal text-zinc-500">
            Opsional
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span className="mt-1.5 text-xs text-zinc-500 leading-snug">{hint}</span>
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
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}