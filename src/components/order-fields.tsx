"use client";

import { QuantityStepper } from "@/components/quantity-stepper";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL, formatShortDate, PAYMENT_LABEL, PAYMENT_METHODS } from "@/lib/format";

export function OrderTextField({
  id,
  label,
  name,
  value,
  placeholder,
  invalid = false,
  onChange,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  placeholder?: string;
  invalid?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-10"
      />
    </div>
  );
}

export function DeliveryDateField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Data da entrega</Label>
      <label className="relative flex h-10 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm">
        <span>{value ? formatShortDate(value) : "Escolher data"}</span>
        <input
          id={id}
          name="delivery_date"
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label="Data da entrega"
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

export function PaymentField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Pagamento</Label>
      <select
        id={id}
        name="payment_method"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
      >
        {PAYMENT_METHODS.map((method) => (
          <option key={method} value={method}>
            {PAYMENT_LABEL[method]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function NotesField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Observações</Label>
      <Textarea
        id={id}
        name="notes"
        value={value}
        placeholder="Sem cebola, troco, horário..."
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function QuantityRow({
  label,
  price,
  quantity,
  inputName,
  onChange,
}: {
  label: string;
  price: number;
  quantity: number;
  inputName: string;
  onChange: (quantity: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
      <div>
        <p className="font-medium text-stone-900">{label}</p>
        <p className="text-sm text-stone-600">{formatBRL(price)}</p>
      </div>
      <QuantityStepper label={label} quantity={quantity} inputName={inputName} onChange={onChange} />
    </div>
  );
}
