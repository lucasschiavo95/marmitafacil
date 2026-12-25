"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql, withTransaction } from "@/lib/db";
import {
  canChangeOrderStatus,
  isIsoDate,
  isOrderStatus,
  isPaymentMethod,
  menuNameKey,
  normalizeCategory,
  parsePriceToCents,
  parseQuantity,
  todayInBrazil,
  type OrderStatus,
} from "@/lib/format";
import { assertSameOriginWrite } from "@/lib/guard";

export type ActionState = { error?: string; ok?: boolean };

function refreshAll() {
  revalidatePath("/");
  revalidatePath("/pedidos");
  revalidatePath("/producao");
  revalidatePath("/entregas");
  revalidatePath("/cardapio");
}

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

export async function createOrder(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const customerName = text(form, "customer_name");
  const phone = text(form, "phone");
  const neighborhood = text(form, "neighborhood");
  const address = text(form, "address");
  const notes = text(form, "notes");
  const payment = text(form, "payment_method") || "pix";
  const paid = form.get("paid") === "on";
  const deliveryDate = text(form, "delivery_date") || todayInBrazil();

  if (customerName.length < 2) return { error: "Informe o nome do cliente." };
  if (!isPaymentMethod(payment)) return { error: "Escolha a forma de pagamento." };
  if (!isIsoDate(deliveryDate)) return { error: "Informe uma data de entrega válida." };

  const menu = await sql<{ id: number; name: string; category: string; price_cents: number; active: boolean }>(
    "select id, name, category, price_cents, active from menu_items",
  );
  const lines: { id: number; name: string; category: string; price: number; quantity: number }[] = [];
  for (const item of menu) {
    const quantity = parseQuantity(form.get(`qty_${item.id}`));
    if (quantity === null) {
      return { error: "Quantidade inválida em um dos itens." };
    }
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
        [customerName, phone, neighborhood, address, notes, payment, paid, deliveryDate],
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

export async function updateOrderStatus(orderId: number, status: string): Promise<ActionState> {
  await assertSameOriginWrite();
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  if (!isOrderStatus(status)) return { error: "Status inválido." };
  const current = await sql<{ status: OrderStatus }>("select status from orders where id = $1", [orderId]);
  if (!current[0]) return { error: "Esse pedido não está mais na lista." };
  if (!canChangeOrderStatus(current[0].status, status)) {
    return { error: current[0].status === "cancelado" ? "Pedido cancelado não pode ser alterado." : "Esse pedido já está nesse status." };
  }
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
  const customerName = text(form, "customer_name");
  const phone = text(form, "phone");
  const neighborhood = text(form, "neighborhood");
  const address = text(form, "address");
  const notes = text(form, "notes");
  const payment = text(form, "payment_method") || "pix";
  const deliveryDate = text(form, "delivery_date");
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  if (customerName.length < 2) return { error: "Informe o nome do cliente." };
  if (!isPaymentMethod(payment)) return { error: "Escolha a forma de pagamento." };
  if (!isIsoDate(deliveryDate)) return { error: "Informe uma data de entrega válida." };

  const current = await sql<{ status: OrderStatus }>("select status from orders where id = $1", [orderId]);
  if (!current[0]) return { error: "Esse pedido não está mais na lista." };
  if (current[0].status === "cancelado") return { error: "Pedido cancelado não pode ser alterado." };

  const existing = await sql<{ id: number; menu_item_id: number | null }>(
    "select id, menu_item_id from order_items where order_id = $1",
    [orderId],
  );
  const menu = await sql<{ id: number; name: string; category: string; price_cents: number; active: boolean }>(
    "select id, name, category, price_cents, active from menu_items",
  );
  const keptIds = new Set(existing.map((item) => item.menu_item_id).filter((id): id is number => id !== null));
  const nextLines: { kind: "existing"; id: number; quantity: number }[] = [];
  const added: { id: number; name: string; category: string; price: number; quantity: number }[] = [];

  for (const item of existing) {
    const quantity = parseQuantity(form.get(`qty_item_${item.id}`));
    if (quantity === null) return { error: "Quantidade inválida em um dos itens." };
    nextLines.push({ kind: "existing", id: item.id, quantity });
  }
  for (const item of menu) {
    if (keptIds.has(item.id)) continue;
    const quantity = parseQuantity(form.get(`qty_menu_${item.id}`));
    if (quantity === null) return { error: "Quantidade inválida em um dos itens." };
    if (quantity === 0) continue;
    if (!item.active) return { error: `${item.name} está fora do cardápio.` };
    added.push({ id: item.id, name: item.name, category: item.category, price: item.price_cents, quantity });
  }
  const remaining = nextLines.filter((line) => line.quantity > 0).length + added.length;
  if (remaining === 0) return { error: "O pedido precisa ter pelo menos um item." };

  try {
    await withTransaction(async (query) => {
      const updated = await query<{ id: number }>(
        `update orders
         set customer_name = $1, phone = $2, neighborhood = $3, address = $4, notes = $5,
             payment_method = $6, delivery_date = $7::date
         where id = $8 and status <> 'cancelado'
         returning id`,
        [customerName, phone, neighborhood, address, notes, payment, deliveryDate, orderId],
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
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  const current = await sql<{ status: OrderStatus }>("select status from orders where id = $1", [orderId]);
  if (!current[0]) return { error: "Esse pedido não está mais na lista." };
  if (current[0].status === "cancelado") return { error: "Pedido cancelado não pode ser alterado." };
  const updated = await sql<{ id: number }>(
    "update orders set paid = $1 where id = $2 and status <> 'cancelado' returning id",
    [paid, orderId],
  );
  if (!updated[0]) return { error: "Esse pedido não está mais na lista." };
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}

export async function saveMenuItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const id = Number(text(form, "id") || 0);
  const name = text(form, "name").replace(/\s+/g, " ");
  const description = text(form, "description");
  const category = normalizeCategory(text(form, "category") || "Marmita");
  const price = parsePriceToCents(text(form, "price"));
  if (name.length < 2) return { error: "Informe o nome do item." };
  if (price === null) return { error: "Informe um preço válido, como 22,00." };

  const duplicate = await sql<{ id: number }>(
    `select id from menu_items
     where lower(regexp_replace(trim(name), '\\s+', ' ', 'g')) = $1
       and id <> $2
     limit 1`,
    [menuNameKey(name), id > 0 ? id : 0],
  );
  if (duplicate[0]) return { error: "Já existe um item com esse nome no cardápio." };

  if (id > 0) {
    const updated = await sql<{ id: number }>(
      `update menu_items set name = $1, description = $2, category = $3, price_cents = $4 where id = $5 returning id`,
      [name, description, category, price, id],
    );
    if (!updated[0]) return { error: "Esse item não está mais no cardápio." };
  } else {
    await sql(
      `insert into menu_items (name, description, category, price_cents) values ($1, $2, $3, $4)`,
      [name, description, category, price],
    );
  }
  refreshAll();
  return { ok: true };
}

export async function setMenuItemActive(id: number, active: boolean): Promise<ActionState> {
  await assertSameOriginWrite();
  if (!Number.isInteger(id) || id < 1) return { error: "Item inválido." };
  const updated = await sql<{ id: number }>(
    "update menu_items set active = $1 where id = $2 returning id",
    [active, id],
  );
  if (!updated[0]) return { error: "Esse item não está mais no cardápio." };
  refreshAll();
  return { ok: true };
}

export async function deleteMenuItem(id: number): Promise<ActionState> {
  await assertSameOriginWrite();
  if (!Number.isInteger(id) || id < 1) return { error: "Item inválido." };
  try {
    await withTransaction(async (query) => {
      await query("update order_items set menu_item_id = null where menu_item_id = $1", [id]);
      const deleted = await query<{ id: number }>("delete from menu_items where id = $1 returning id", [id]);
      if (!deleted[0]) throw new Error("missing");
    });
  } catch {
    return { error: "Não foi possível apagar esse item." };
  }
  refreshAll();
  return { ok: true };
}

export async function saveBusinessName(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const name = text(form, "business_name");
  if (name.length < 2) return { error: "Informe o nome da marmitaria." };
  await sql(
    `insert into settings (key, value) values ('business_name', $1)
     on conflict (key) do update set value = excluded.value`,
    [name],
  );
  refreshAll();
  return { ok: true };
}

export async function dismissSampleBanner(): Promise<void> {
  await assertSameOriginWrite();
  await sql(
    `insert into settings (key, value) values ('sample_banner', '0')
     on conflict (key) do update set value = excluded.value`,
  );
  refreshAll();
}

export async function clearSampleData(): Promise<void> {
  await assertSameOriginWrite();
  await withTransaction(async (query) => {
    await query("delete from order_items where order_id in (select id from orders where is_sample = true)");
    await query("delete from orders where is_sample = true");
    await query(
      `update order_items
       set menu_item_id = null
       where menu_item_id in (select id from menu_items where is_sample = true)`,
    );
    await query("delete from menu_items where is_sample = true");
    await query(
      `insert into settings (key, value) values ('sample_banner', '0')
       on conflict (key) do update set value = excluded.value`,
    );
    await query(
      `update settings set value = 'Minha marmitaria'
       where key = 'business_name' and value = 'Cozinha da Lapa'`,
    );
    const remaining = await query<{ count: string }>("select count(*)::text as count from orders");
    if (remaining[0]?.count === "0") {
      await query("select setval(pg_get_serial_sequence('orders', 'id'), 1, false)");
    }
  });
  refreshAll();
}
