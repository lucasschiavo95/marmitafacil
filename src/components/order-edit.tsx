"use client";

import { useActionState } from "react";
import { updateOrderDetails, type ActionState } from "@/lib/actions";
import { formatShortDate } from "@/lib/format";
import type { Order } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

export function OrderEdit({ order }: { order: Order }) {
  const [state, action, pending] = useActionState(updateOrderDetails, initial);

  return (
    <details className="mt-4 rounded-2xl border border-orange-900/10 bg-white p-4">
      <summary className="cursor-pointer font-heading text-xl text-orange-950">Corrigir pedido</summary>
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
      {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-emerald-800">Pedido atualizado.</p> : null}
      <Button type="submit" disabled={pending} className="bg-orange-900 text-orange-50 hover:bg-orange-800">
        {pending ? "Salvando..." : "Salvar correção"}
      </Button>
      </form>
    </details>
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
