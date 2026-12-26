"use client";

import { useActionState, useMemo, useState } from "react";
import { updateOrderDetails, type ActionState } from "@/lib/order-actions";
import { QuantityStepper } from "@/components/quantity-stepper";
import { formatBRL, formatShortDate } from "@/lib/format";
import type { MenuItem, Order } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

function quantitiesFrom(order: Order): Record<number, number> {
  return Object.fromEntries(order.items.map((item) => [item.id, item.quantity]));
}

export function OrderEdit({ order, menu }: { order: Order; menu: MenuItem[] }) {
  const [state, action, pending] = useActionState(updateOrderDetails, initial);
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState(order.customer_name);
  const [phone, setPhone] = useState(order.phone);
  const [neighborhood, setNeighborhood] = useState(order.neighborhood);
  const [address, setAddress] = useState(order.address);
  const [notes, setNotes] = useState(order.notes);
  const [payment, setPayment] = useState(order.payment_method);
  const [itemQty, setItemQty] = useState<Record<number, number>>(() => quantitiesFrom(order));
  const [menuQty, setMenuQty] = useState<Record<number, number>>({});
  const [deliveryDate, setDeliveryDate] = useState(order.delivery_date);
  const saved = `${order.customer_name}|${order.phone}|${order.neighborhood}|${order.address}|${order.notes}|${order.payment_method}|${order.delivery_date}|${order.items.map((item) => `${item.id}:${item.quantity}`).join(",")}`;
  const [seenSaved, setSeenSaved] = useState(saved);
  const [seenOk, setSeenOk] = useState(false);
  if (saved !== seenSaved) {
    setSeenSaved(saved);
    setCustomerName(order.customer_name);
    setPhone(order.phone);
    setNeighborhood(order.neighborhood);
    setAddress(order.address);
    setNotes(order.notes);
    setPayment(order.payment_method);
    setDeliveryDate(order.delivery_date);
    setItemQty(quantitiesFrom(order));
    setMenuQty({});
  }
  if (Boolean(state.ok) !== seenOk) {
    setSeenOk(Boolean(state.ok));
    if (state.ok) setOpen(true);
  }

  const linked = new Set(order.items.map((item) => item.menu_item_id).filter((id): id is number => id !== null));
  const extras = menu.filter((item) => item.active && !linked.has(item.id));

  const total = useMemo(() => {
    const current = order.items.reduce((sum, item) => sum + (itemQty[item.id] ?? 0) * item.unit_price_cents, 0);
    const added = extras.reduce((sum, item) => sum + (menuQty[item.id] ?? 0) * item.price_cents, 0);
    return current + added;
  }, [extras, itemQty, menuQty, order.items]);

  return (
    <div className="mt-4">
      {state.ok ? <p className="mb-3 text-sm text-emerald-800">Correção salva.</p> : null}
      <details
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
        className="rounded-2xl border border-orange-900/10 bg-white p-4"
      >
        <summary className="cursor-pointer py-2 font-heading text-xl text-orange-950">Corrigir pedido</summary>
        <form action={action} className="mt-3 space-y-3">
          <input type="hidden" name="order_id" value={order.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome" name="customer_name" value={customerName} onChange={setCustomerName} />
            <Field label="WhatsApp" name="phone" value={phone} onChange={setPhone} />
            <Field label="Bairro" name="neighborhood" value={neighborhood} onChange={setNeighborhood} />
            <Field label="Endereço" name="address" value={address} onChange={setAddress} />
            <div className="space-y-1.5">
              <Label htmlFor="edit_delivery_date">Data da entrega</Label>
              <label className="relative flex h-10 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm">
                <span>{formatShortDate(deliveryDate)}</span>
                <input
                  id="edit_delivery_date"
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
              <Label htmlFor="edit_payment_method">Pagamento</Label>
              <select
                id="edit_payment_method"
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
          <div className="space-y-1.5">
            <Label htmlFor="edit_notes">Observações</Label>
            <Textarea id="edit_notes" name="notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <div className="space-y-3">
            <h3 className="font-heading text-lg text-orange-950">Itens</h3>
            {order.items.map((item) => (
              <QuantityRow
                key={item.id}
                label={item.name}
                price={item.unit_price_cents}
                quantity={itemQty[item.id] ?? 0}
                inputName={`qty_item_${item.id}`}
                onChange={(quantity) => setItemQty((current) => ({ ...current, [item.id]: quantity }))}
              />
            ))}
            {extras.map((item) => (
              <QuantityRow
                key={`menu-${item.id}`}
                label={item.name}
                price={item.price_cents}
                quantity={menuQty[item.id] ?? 0}
                inputName={`qty_menu_${item.id}`}
                onChange={(quantity) => setMenuQty((current) => ({ ...current, [item.id]: quantity }))}
              />
            ))}
            <p className="flex justify-between text-sm">
              <span className="text-stone-600">Total corrigido</span>
              <strong className="text-orange-950">{formatBRL(total)}</strong>
            </p>
          </div>
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          <Button type="submit" disabled={pending} className="h-10 bg-orange-900 text-orange-50 hover:bg-orange-800">
            {pending ? "Salvando..." : "Salvar correção"}
          </Button>
        </form>
      </details>
    </div>
  );
}

function QuantityRow({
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

function Field({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = `edit_${name}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} value={value} onChange={(event) => onChange(event.target.value)} className="h-10" />
    </div>
  );
}
