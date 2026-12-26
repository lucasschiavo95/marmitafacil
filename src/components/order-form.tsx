"use client";

import { useActionState, useMemo, useState } from "react";
import { createOrder, type ActionState } from "@/lib/order-actions";
import { DeliveryDateField, NotesField, OrderTextField, PaymentField, QuantityRow } from "@/components/order-fields";
import { digitsOnly, formatBRL, groupByCategory } from "@/lib/format";
import type { MenuItem, RecentCustomer } from "@/lib/queries";
import { Button } from "@/components/ui/button";

const initial: ActionState = {};

export function OrderForm({
  items,
  customers,
  today,
}: {
  items: MenuItem[];
  customers: RecentCustomer[];
  today: string;
}) {
  const [state, action, pending] = useActionState(createOrder, initial);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [itemError, setItemError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [payment, setPayment] = useState("pix");
  const [paid, setPaid] = useState(false);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + (qty[item.id] ?? 0) * item.price_cents, 0),
    [items, qty],
  );
  const groups = groupByCategory(items);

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
        const selected = Object.values(qty).some((quantity) => quantity > 0);
        if (customerName.trim().length < 2) {
          event.preventDefault();
          setNameError("Informe o nome do cliente.");
        } else {
          setNameError(null);
        }
        if (phone.trim() && digitsOnly(phone).length < 10) {
          event.preventDefault();
          setPhoneError("Informe o WhatsApp com DDD, como 11 98888-1234.");
        } else {
          setPhoneError(null);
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
        {customers.length > 0 ? (
          <div className="space-y-1.5">
            <label htmlFor="cliente_anterior" className="text-sm font-medium text-stone-700">
              Cliente que já pediu
            </label>
            <select
              id="cliente_anterior"
              defaultValue=""
              className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              onChange={(event) => {
                const customer = customers[Number(event.target.value)];
                if (!customer) return;
                setCustomerName(customer.customer_name);
                setPhone(customer.phone);
                setNeighborhood(customer.neighborhood);
                setAddress(customer.address);
              }}
            >
              <option value="">Escolher para preencher nome, WhatsApp e endereço</option>
              {customers.map((customer, index) => (
                <option key={`${customer.phone}-${customer.customer_name}-${index}`} value={index}>
                  {customer.customer_name}
                  {customer.neighborhood ? ` · ${customer.neighborhood}` : ""}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {nameError ? <p className="text-sm text-red-700">{nameError}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <OrderTextField id="novo_customer_name" label="Nome" name="customer_name" value={customerName} placeholder="Nome do cliente" onChange={setCustomerName} />
          <div>
            <OrderTextField
              id="novo_phone"
              label="WhatsApp"
              name="phone"
              value={phone}
              placeholder="DDD e número"
              invalid={Boolean(phoneError || state.error?.includes("WhatsApp"))}
              onChange={setPhone}
            />
            {phoneError || state.error?.includes("WhatsApp") ? (
              <p className="mt-1 text-sm text-red-700">{phoneError ?? state.error}</p>
            ) : null}
          </div>
          <OrderTextField id="novo_neighborhood" label="Bairro" name="neighborhood" value={neighborhood} placeholder="Bairro" onChange={setNeighborhood} />
          <OrderTextField id="novo_address" label="Endereço" name="address" value={address} placeholder="Rua, número" onChange={setAddress} />
        </div>
        <p className="text-xs text-stone-500">O WhatsApp precisa do DDD para abrir a conversa.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <DeliveryDateField id="novo_delivery_date" value={deliveryDate} onChange={setDeliveryDate} />
          <PaymentField id="novo_payment_method" value={payment} onChange={setPayment} />
        </div>
        <label className="flex min-h-10 items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            name="paid"
            checked={paid}
            onChange={(event) => setPaid(event.target.checked)}
            className="size-6 accent-orange-800"
          />
          Já está pago
        </label>
        <NotesField id="novo_notes" value={notes} onChange={setNotes} />
      </section>

      <section className="order-1 space-y-4 rounded-2xl border border-orange-900/10 bg-white p-4 sm:p-5 lg:order-2">
        <h2 className="font-heading text-xl text-orange-950">Itens</h2>
        <p className="text-sm text-stone-600">Marque as quantidades. Depois confira o cliente e salve o pedido.</p>
        {groups.map(([category, group]) => (
          <div key={category} className="space-y-3">
            <h3 className="text-sm font-medium text-stone-600">{category}</h3>
            <ul className="space-y-3">
              {group.map((item) => (
                <li key={item.id}>
                  <QuantityRow
                    label={item.name}
                    price={item.price_cents}
                    quantity={qty[item.id] ?? 0}
                    inputName={`qty_${item.id}`}
                    onChange={(quantity) => setQty((current) => ({ ...current, [item.id]: quantity }))}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="flex items-center justify-between text-sm">
          <span className="text-stone-600">Total</span>
          <strong className="text-lg text-orange-950">{formatBRL(total)}</strong>
        </div>
      </section>
      <div className="order-3 space-y-3 lg:col-start-2">
        {itemError || (state.error && !state.error.includes("WhatsApp")) ? (
          <p className="text-sm text-red-700">{itemError ?? state.error}</p>
        ) : null}
        <Button type="submit" className="h-10 w-full bg-orange-900 text-orange-50 hover:bg-orange-800" disabled={pending}>
          {pending ? "Salvando..." : "Salvar pedido"}
        </Button>
      </div>
    </form>
  );
}
