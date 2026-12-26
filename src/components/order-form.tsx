"use client";

import { useActionState, useMemo, useState } from "react";
import { createOrder, type ActionState } from "@/lib/order-actions";
import { QuantityStepper } from "@/components/quantity-stepper";
import { formatBRL, formatShortDate } from "@/lib/format";
import type { MenuItem } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

export function OrderForm({ items, today }: { items: MenuItem[]; today: string }) {
  const [state, action, pending] = useActionState(createOrder, initial);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [nameError, setNameError] = useState<string | null>(null);
  const [itemError, setItemError] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [payment, setPayment] = useState("pix");

  const total = useMemo(
    () => items.reduce((sum, item) => sum + (qty[item.id] ?? 0) * item.price_cents, 0),
    [items, qty],
  );

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-orange-900/10 bg-white p-5 text-sm text-stone-700">
        Cadastre pelo menos um item ativo no cardápio antes de lançar um pedido.{" "}
        <a href="/cardapio" className="font-medium text-orange-900 underline-offset-4 hover:underline">
          Abrir cardápio
        </a>
      </p>
    );
  }

  return (
    <form
      action={action}
      autoComplete="off"
      noValidate
      className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]"
      onSubmit={(event) => {
        const name = String(new FormData(event.currentTarget).get("customer_name") ?? "").trim();
        const selected = Object.values(qty).some((quantity) => quantity > 0);
        if (name.length < 2) {
          event.preventDefault();
          setNameError("Informe o nome do cliente.");
        } else {
          setNameError(null);
        }
        if (!selected) {
          event.preventDefault();
          setItemError("Adicione pelo menos um item ao pedido.");
        } else {
          setItemError(null);
        }
      }}
    >
      <section className="order-2 space-y-4 rounded-2xl border border-orange-900/10 bg-white p-4 sm:p-5 lg:order-1">
        <h2 className="font-heading text-xl text-orange-950">Cliente</h2>
        {nameError ? <p className="text-sm text-red-700">{nameError}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome" name="customer_name" placeholder="Nome do cliente" />
          <Field label="WhatsApp" name="phone" placeholder="DDD e número" />
          <Field label="Bairro" name="neighborhood" placeholder="Bairro" />
          <Field label="Endereço" name="address" placeholder="Rua, número" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="novo_delivery_date">Data da entrega</Label>
            <label className="relative flex h-10 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm">
              <span>{deliveryDate ? formatShortDate(deliveryDate) : "Escolher data"}</span>
              <input
                id="novo_delivery_date"
                name="delivery_date"
                type="date"
                value={deliveryDate}
                onChange={(event) => setDeliveryDate(event.target.value)}
                aria-label="Data da entrega"
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="novo_payment_method">Pagamento</Label>
            <select
              id="novo_payment_method"
              name="payment_method"
              value={payment}
              onChange={(event) => setPayment(event.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cartao">Cartão</option>
            </select>
          </div>
        </div>
        <label className="flex min-h-10 items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" name="paid" className="size-6 accent-orange-800" />
          Já está pago
        </label>
        <div className="space-y-1.5">
          <Label htmlFor="novo_notes">Observações</Label>
          <Textarea id="novo_notes" name="notes" placeholder="Sem cebola, troco, horário..." />
        </div>
      </section>

      <section className="order-1 space-y-4 rounded-2xl border border-orange-900/10 bg-white p-4 sm:p-5 lg:order-2">
        <h2 className="font-heading text-xl text-orange-950">Itens</h2>
        <p className="text-sm text-stone-600">Marque as quantidades. Depois confira o cliente e salve o pedido.</p>
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
              <div>
                <p className="font-medium text-stone-900">{item.name}</p>
                <p className="text-sm text-stone-600">{formatBRL(item.price_cents)}</p>
              </div>
              <QuantityStepper
                label={item.name}
                quantity={qty[item.id] ?? 0}
                inputName={`qty_${item.id}`}
                onChange={(quantity) => setQty((current) => ({ ...current, [item.id]: quantity }))}
              />
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between text-sm">
          <span className="text-stone-600">Total</span>
          <strong className="text-lg text-orange-950">{formatBRL(total)}</strong>
        </div>
      </section>
      <div className="order-3 space-y-3 lg:col-start-2">
        {itemError || state.error ? <p className="text-sm text-red-700">{itemError ?? state.error}</p> : null}
        <Button type="submit" className="h-10 w-full bg-orange-900 text-orange-50 hover:bg-orange-800" disabled={pending}>
          {pending ? "Salvando..." : "Salvar pedido"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`novo_${name}`}>{label}</Label>
      <Input id={`novo_${name}`} name={name} placeholder={placeholder} required={required} className="h-10" />
    </div>
  );
}
