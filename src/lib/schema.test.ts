import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

async function migratedDb() {
  const db = new PGlite();
  const files = (await readdir("migrations")).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}

test("sample kitchen starts with menu, orders, and item categories", async () => {
  const db = await migratedDb();
  const menu = await db.query<{ count: string }>("select count(*)::text as count from menu_items");
  const orders = await db.query<{ count: string }>("select count(*)::text as count from orders");
  const missingCategory = await db.query<{ count: string }>(
    "select count(*)::text as count from order_items where category = 'Outros'",
  );
  const total = await db.query<{ total: string }>(
    `select coalesce(sum(unit_price_cents * quantity), 0)::text as total
     from order_items
     join orders on orders.id = order_items.order_id
     where orders.customer_name = 'Marina Alves'`,
  );
  assert.equal(menu.rows[0]?.count, "6");
  assert.equal(orders.rows[0]?.count, "5");
  assert.equal(missingCategory.rows[0]?.count, "0");
  assert.equal(total.rows[0]?.total, "6000");
  await db.close();
});

test("menu names stay unique despite case and extra spaces", async () => {
  const db = await migratedDb();
  await assert.rejects(
    db.query("insert into menu_items (name, price_cents) values ($1, $2)", ["  frango   grelhado ", 2200]),
  );
  await db.close();
});
