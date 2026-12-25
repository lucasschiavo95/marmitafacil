"use server";

import { refreshAll } from "@/lib/action-helpers";
import { sql, withTransaction } from "@/lib/db";
import { assertSameOriginWrite } from "@/lib/guard";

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
