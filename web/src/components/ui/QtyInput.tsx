"use client";

import type { InputHTMLAttributes } from "react";
import { inputClassName } from "@/components/ui/qora-field";
import { formatIntegerId, parseNumericInput } from "@/lib/numericInput";

type QtyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "inputMode"
> & {
  value: string;
  onValueChange: (digits: string) => void;
};

export function QtyInput({
  value,
  onValueChange,
  className,
  ...rest
}: QtyInputProps) {
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={inputClassName(className)}
      value={formatIntegerId(value)}
      onChange={(e) => onValueChange(parseNumericInput(e.target.value))}
    />
  );
}