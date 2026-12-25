"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql, withTransaction } from "@/lib/db";
import { isIsoDate, isOrderStatus, isPaymentMethod, normalizeCategory, parsePriceToCents, todayInBrazil } from "@/lib/format";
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
    const quantity = Number(form.get(`qty_${item.id}`) ?? 0);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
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
  const updated = await sql<{ id: number }>(
    "update orders set status = $1 where id = $2 returning id",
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

  const updated = await sql<{ id: number }>(
    `update orders
     set customer_name = $1, phone = $2, neighborhood = $3, address = $4, notes = $5,
         payment_method = $6, delivery_date = $7::date
     where id = $8
     returning id`,
    [customerName, phone, neighborhood, address, notes, payment, deliveryDate, orderId],
  );
  if (!updated[0]) return { error: "Esse pedido não está mais na lista." };
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}

export async function setOrderPaid(orderId: number, paid: boolean): Promise<ActionState> {
  await assertSameOriginWrite();
  if (!Number.isInteger(orderId) || orderId < 1) return { error: "Pedido inválido." };
  const updated = await sql<{ id: number }>("update orders set paid = $1 where id = $2 returning id", [paid, orderId]);
  if (!updated[0]) return { error: "Esse pedido não está mais na lista." };
  refreshAll();
  revalidatePath(`/pedidos/${orderId}`);
  return { ok: true };
}

export async function saveMenuItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const id = Number(text(form, "id") || 0);
  const name = text(form, "name");
  const description = text(form, "description");
  const category = normalizeCategory(text(form, "category") || "Marmita");
  const price = parsePriceToCents(text(form, "price"));
  if (name.length < 2) return { error: "Informe o nome do item." };
  if (price === null) return { error: "Informe um preço válido, como 22,00." };

  if (id > 0) {
    await sql(
      `update menu_items set name = $1, description = $2, category = $3, price_cents = $4 where id = $5`,
      [name, description, category, price, id],
    );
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
  await sql("update menu_items set active = $1 where id = $2", [active, id]);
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
