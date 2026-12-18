"use client";

import type { InputHTMLAttributes } from "react";
import { inputClassName } from "@/components/ui/qora-field";
import { formatRupiahInput, parseNumericInput } from "@/lib/numericInput";

type RupiahInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "inputMode"
> & {
  value: string;
  onValueChange: (digits: string) => void;
};

export function RupiahInput({
  value,
  onValueChange,
  className,
  ...rest
}: RupiahInputProps) {
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={inputClassName(className)}
      value={formatRupiahInput(value)}
      onChange={(e) => onValueChange(parseNumericInput(e.target.value))}
    />
  );
}