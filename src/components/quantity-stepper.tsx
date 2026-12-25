"use client";

import { Button } from "@/components/ui/button";

export function QuantityStepper({
  label,
  quantity,
  inputName,
  onChange,
}: {
  label: string;
  quantity: number;
  inputName: string;
  onChange: (quantity: number) => void;
}) {
  function setQuantity(value: string) {
    const parsed = Number(value);
    onChange(Number.isInteger(parsed) ? Math.max(0, Math.min(99, parsed)) : 0);
  }

  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon" className="size-10" onClick={() => onChange(Math.max(0, quantity - 1))} aria-label={`Tirar ${label}`}>
        −
      </Button>
      <input
        type="number"
        min={0}
        max={99}
        inputMode="numeric"
        aria-label={`Quantidade de ${label}`}
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        className="h-10 w-14 rounded-lg border border-orange-900/15 bg-white text-center text-sm font-semibold"
      />
      <Button type="button" variant="outline" size="icon" className="size-10" onClick={() => onChange(Math.min(99, quantity + 1))} aria-label={`Adicionar ${label}`}>
        +
      </Button>
      <input type="hidden" name={inputName} value={quantity} />
    </div>
  );
}
