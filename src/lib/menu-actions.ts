"use server";

import { refreshAll, text, type ActionState } from "@/lib/action-helpers";
import { sql, withTransaction } from "@/lib/db";
import { FIELD_LIMITS, menuNameKey, normalizeCategory, parsePriceToCents } from "@/lib/format";
import { assertSameOriginWrite } from "@/lib/guard";

export type { ActionState };

export async function saveMenuItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  await assertSameOriginWrite();
  const id = Number(text(form, "id") || 0);
  const name = text(form, "name").replace(/\s+/g, " ");
  const description = text(form, "description");
  const category = normalizeCategory(text(form, "category") || "Marmita");
  const price = parsePriceToCents(text(form, "price"));
  if (name.length < 2) return { error: "Informe o nome do item." };
  if (name.length > FIELD_LIMITS.menuName) return { error: "O nome do item está longo demais." };
  if (description.length > FIELD_LIMITS.description) return { error: "A descrição está longa demais." };
  if (price === null || price === 0) return { error: "Informe um preço maior que zero, como 22,00." };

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
  if (name.length > FIELD_LIMITS.businessName) return { error: "O nome da marmitaria está longo demais." };
  await sql(
    `insert into settings (key, value) values ('business_name', $1)
     on conflict (key) do update set value = excluded.value`,
    [name],
  );
  refreshAll();
  return { ok: true };
}
