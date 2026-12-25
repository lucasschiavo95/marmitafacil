"use client";

import { useActionState, useMemo, useState } from "react";
import { updateOrderDetails, type ActionState } from "@/lib/actions";
import { formatBRL, formatShortDate } from "@/lib/format";
import type { MenuItem, Order } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

export function OrderEdit({ order, menu }: { order: Order; menu: MenuItem[] }) {
  const [state, action, pending] = useActionState(updateOrderDetails, initial);
  const [itemQty, setItemQty] = useState<Record<number, number>>(() =>
    Object.fromEntries(order.items.map((item) => [item.id, item.quantity])),
  );
  const [menuQty, setMenuQty] = useState<Record<number, number>>({});
  const linked = new Set(order.items.map((item) => item.menu_item_id).filter((id): id is number => id !== null));
  const extras = menu.filter((item) => item.active && !linked.has(item.id));

  const total = useMemo(() => {
    const current = order.items.reduce((sum, item) => sum + (itemQty[item.id] ?? 0) * item.unit_price_cents, 0);
    const added = extras.reduce((sum, item) => sum + (menuQty[item.id] ?? 0) * item.price_cents, 0);
    return current + added;
  }, [extras, itemQty, menuQty, order.items]);

  return (
    <details className="mt-4 rounded-2xl border border-orange-900/10 bg-white p-4">
      <summary className="cursor-pointer py-2 font-heading text-xl text-orange-950">Corrigir pedido</summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="order_id" value={order.id} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome" name="customer_name" defaultValue={order.customer_name} />
          <Field label="WhatsApp" name="phone" defaultValue={order.phone} />
          <Field label="Bairro" name="neighborhood" defaultValue={order.neighborhood} />
          <Field label="Endereço" name="address" defaultValue={order.address} />
          <div className="space-y-1.5">
            <Label htmlFor="delivery_date">Data da entrega</Label>
            <Input id="delivery_date" name="delivery_date" type="date" defaultValue={order.delivery_date} className="h-10" />
            <p className="text-xs text-stone-500">{formatShortDate(order.delivery_date)}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payment_method">Pagamento</Label>
            <select
              id="payment_method"
              name="payment_method"
              defaultValue={order.payment_method}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cartao">Cartão</option>
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notes">Observações</Label>
          <Textarea id="notes" name="notes" defaultValue={order.notes} />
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
        {state.ok ? <p className="text-sm text-emerald-800">Pedido atualizado.</p> : null}
        <Button type="submit" disabled={pending} className="h-10 bg-orange-900 text-orange-50 hover:bg-orange-800">
          {pending ? "Salvando..." : "Salvar correção"}
        </Button>
      </form>
    </details>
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
  function setQuantity(value: string) {
    const parsed = Number(value);
    onChange(Number.isInteger(parsed) ? Math.max(0, Math.min(99, parsed)) : 0);
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
      <div>
        <p className="font-medium text-stone-900">{label}</p>
        <p className="text-sm text-stone-600">{formatBRL(price)}</p>
      </div>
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
    </div>
  );
}

function Field({ label, name, defaultValue }: { label: string; name: string; defaultValue: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue} className="h-10" />
    </div>
  );
}
