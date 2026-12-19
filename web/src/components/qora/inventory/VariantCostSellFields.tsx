"use client";

import { Field } from "@/components/ui/qora-field";
import { RupiahInput } from "@/components/ui/RupiahInput";
import { copy } from "@/lib/copy";

const a = copy.admin;

export function VariantCostSellFields({
  cost,
  sell,
  onCost,
  onSell,
}: {
  cost: string;
  sell: string;
  onCost: (v: string) => void;
  onSell: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label="HPP / modal (Rp)" htmlFor="var-cost" hint={a.variantCostHint}>
        <RupiahInput
          id="var-cost"
          required
          placeholder="500"
          value={cost}
          onValueChange={onCost}
        />
      </Field>
      <Field
        label="Harga jual default (Rp)"
        htmlFor="var-sell"
        optional
        hint="Opsional — mempercepat entri kasir."
      >
        <RupiahInput
          id="var-sell"
          placeholder="10000"
          value={sell}
          onValueChange={onSell}
        />
      </Field>
    </div>
  );
}