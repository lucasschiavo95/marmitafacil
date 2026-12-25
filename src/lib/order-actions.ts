"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { refreshAll, text, type ActionState } from "@/lib/action-helpers";
import { sql, withTransaction } from "@/lib/db";
import {
  canChangeOrderStatus,
  isIsoDate,
  isOrderStatus,
  isPaymentMethod,
  parseQuantity,
  todayInBrazil,
  type OrderStatus,
} from "@/lib/format";
import { assertSameOriginWrite } from "@/lib/guard";

export type { ActionState };

function readCustomer(form: FormData) {
  return {
    customerName: text(form, "customer_name"),
    phone: text(form, "phone"),
    neighborhood: text(form, "neighborhood"),
    address: text(form, "address"),
    notes: text(form, "notes"),
    payment: text(form, "payment_method") || "pix",
    deliveryDate: text(form, "delivery_date") || todayInBrazil(),
  };
}

function customerError(customer: ReturnType<typeof readCustomer>): string | null {
  if (customer.customerName.length < 2) return "Informe o nome do cliente.";
  if (!isPaymentMethod(customer.payment)) return "Escolha a forma de pagamento.";
  if (!isIsoDate(customer.deliveryDate)) return "Informe uma data de entrega válida.";
  return null;
}

export async function createOrder(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const customer = readCustomer(form);
  const paid = form.get("paid") === "on";
  const invalid = customerError(customer);
  if (invalid) return { error: invalid };

  const menu = await sql<{ id: number; name: string; category: string; price_cents: number; active: boolean }>(
    "select id, name, category, price_cents, active from menu_items",
  );
  const lines: { id: number; name: string; category: string; price: number; quantity: number }[] = [];
  for (const item of menu) {
    const quantity = parseQuantity(form.get(`qty_${item.id}`));
    if (quantity === null) return { error: "Quantidade inválida em um dos itens." };
    if (quantity > 0) {
      if (!item.active) return { error: `${item.name} está fora do cardápio.` };
      lines.push({ id: item.id, name: item.name, category: item.category, price: item.price_cents, quantity });
    }
  }
  if (lines.length === 0) return { error: "Adicione pelo menos um item ao pedido." };

  let orderId: number;
  try {
    orderId = await withTransaction(async (query) => {
      const inserted = await query<{ id: number }>(
        `insert into orders (customer_name, phone, neighborhood, address, notes, payment_method, paid, status, delivery_date)
         values ($1, $2, $3, $4, $5, $6, $7, 'novo', $8::date)
         returning id`,
        [
          customer.customerName,
          customer.phone,
          customer.neighborhood,
          customer.address,
          customer.notes,
          customer.payment,
          paid,
          customer.deliveryDate,
        ],
      );
      const id = inserted[0]?.id;
      if (!id) throw new Error("Não foi possível salvar o pedido.");
      for (const line of lines) {
        await query(
          `insert into order_items (order_id, menu_item_id, name, category, unit_price_cents, quantity)
           values ($1, $2, $3, $4, $5, $6)`,
          [id, line.id, line.name, line.category, line.price, line.quantity],
        );
      }
      return id;
    });
  } catch {
    return { error: "Não foi possível salvar o pedido." };
  }

  refreshAll();
  redirect(`/pedidos/${orderId}`);
}

async function openOrder(orderId: number): Promise<{ status: OrderStatus } | { error: string }> {
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  const current = await sql<{ status: OrderStatus }>("select status from orders where id = $1", [orderId]);
  if (!current[0]) return { error: "Esse pedido não está mais na lista." };
  if (current[0].status === "cancelado") return { error: "Pedido cancelado não pode ser alterado." };
  return current[0];
}

export async function updateOrderStatus(orderId: number, status: string): Promise<ActionState> {
  await assertSameOriginWrite();
  if (!isOrderStatus(status)) return { error: "Status inválido." };
  const current = await openOrder(orderId);
  if ("error" in current) return current;
  if (!canChangeOrderStatus(current.status, status)) return { error: "Esse pedido já está nesse status." };
  const updated = await sql<{ id: number }>(
    "update orders set status = $1 where id = $2 and status <> 'cancelado' returning id",
    [status, orderId],
  );
  if (!updated[0]) return { error: "Esse pedido não está mais na lista." };
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}

export async function updateOrderDetails(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const orderId = Number(text(form, "order_id"));
  const customer = readCustomer(form);
  const invalid = customerError(customer);
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  if (invalid) return { error: invalid };

  const current = await openOrder(orderId);
  if ("error" in current) return current;

  const existing = await sql<{ id: number; menu_item_id: number | null }>(
    "select id, menu_item_id from order_items where order_id = $1",
    [orderId],
  );
  const menu = await sql<{ id: number; name: string; category: string; price_cents: number; active: boolean }>(
    "select id, name, category, price_cents, active from menu_items",
  );
  const keptIds = new Set(existing.map((item) => item.menu_item_id).filter((id): id is number => id !== null));
  const nextLines: { id: number; quantity: number }[] = [];
  const added: { id: number; name: string; category: string; price: number; quantity: number }[] = [];

  for (const item of existing) {
    const quantity = parseQuantity(form.get(`qty_item_${item.id}`));
    if (quantity === null) return { error: "Quantidade inválida em um dos itens." };
    nextLines.push({ id: item.id, quantity });
  }
  for (const item of menu) {
    if (keptIds.has(item.id)) continue;
    const quantity = parseQuantity(form.get(`qty_menu_${item.id}`));
    if (quantity === null) return { error: "Quantidade inválida em um dos itens." };
    if (quantity === 0) continue;
    if (!item.active) return { error: `${item.name} está fora do cardápio.` };
    added.push({ id: item.id, name: item.name, category: item.category, price: item.price_cents, quantity });
  }
  if (nextLines.filter((line) => line.quantity > 0).length + added.length === 0) {
    return { error: "O pedido precisa ter pelo menos um item." };
  }

  try {
    await withTransaction(async (query) => {
      const updated = await query<{ id: number }>(
        `update orders
         set customer_name = $1, phone = $2, neighborhood = $3, address = $4, notes = $5,
             payment_method = $6, delivery_date = $7::date
         where id = $8 and status <> 'cancelado'
         returning id`,
        [
          customer.customerName,
          customer.phone,
          customer.neighborhood,
          customer.address,
          customer.notes,
          customer.payment,
          customer.deliveryDate,
          orderId,
        ],
      );
      if (!updated[0]) throw new Error("missing");
      for (const line of nextLines) {
        if (line.quantity === 0) {
          await query("delete from order_items where id = $1 and order_id = $2", [line.id, orderId]);
        } else {
          await query("update order_items set quantity = $1 where id = $2 and order_id = $3", [line.quantity, line.id, orderId]);
        }
      }
      for (const line of added) {
        await query(
          `insert into order_items (order_id, menu_item_id, name, category, unit_price_cents, quantity)
           values ($1, $2, $3, $4, $5, $6)`,
          [orderId, line.id, line.name, line.category, line.price, line.quantity],
        );
      }
    });
  } catch {
    return { error: "Não foi possível salvar a correção." };
  }
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}

export async function setOrderPaid(orderId: number, paid: boolean): Promise<ActionState> {
  await assertSameOriginWrite();
  const current = await openOrder(orderId);
  if ("error" in current) return current;
  const updated = await sql<{ id: number }>(
    "update orders set paid = $1 where id = $2 and status <> 'cancelado' returning id",
    [paid, orderId],
  );
  if (!updated[0]) return { error: "Esse pedido não está mais na lista." };
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}
