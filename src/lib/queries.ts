import { io } from "next/cache";
import { sql } from "@/lib/db";
import { todayInBrazil, type OrderStatus } from "@/lib/format";

export type MenuItem = {
  id: number;
  name: string;
  description: string;
  category: string;
  price_cents: number;
  active: boolean;
};

export type OrderItem = {
  id: number;
  order_id: number;
  menu_item_id: number | null;
  name: string;
  unit_price_cents: number;
  quantity: number;
};

export type Order = {
  id: number;
  customer_name: string;
  phone: string;
  neighborhood: string;
  address: string;
  notes: string;
  payment_method: string;
  paid: boolean;
  status: OrderStatus;
  delivery_date: string;
  items: OrderItem[];
  total_cents: number;
};

export type ProductionLine = {
  name: string;
  category: string;
  quantity: number;
};

async function ready() {
  await io();
}

export async function getBusinessName(): Promise<string> {
  await ready();
  const rows = await sql<{ value: string }>("select value from settings where key = $1", ["business_name"]);
  return rows[0]?.value || "MarmitaFácil";
}

export async function showSampleBanner(): Promise<boolean> {
  await ready();
  const rows = await sql<{ value: string }>("select value from settings where key = $1", ["sample_banner"]);
  return rows[0]?.value === "1";
}

export async function hasSampleData(): Promise<boolean> {
  await ready();
  const rows = await sql<{ present: boolean }>(
    `select exists(select 1 from orders where is_sample = true)
        or exists(select 1 from menu_items where is_sample = true) as present`,
  );
  return Boolean(rows[0]?.present);
}

export async function hasActiveMenu(): Promise<boolean> {
  await ready();
  const rows = await sql<{ present: boolean }>("select exists(select 1 from menu_items where active = true) as present");
  return Boolean(rows[0]?.present);
}

export async function listMenuItems(activeOnly = false): Promise<MenuItem[]> {
  await ready();
  if (activeOnly) {
    return sql<MenuItem>(
      "select id, name, description, category, price_cents, active from menu_items where active = true order by category, name",
    );
  }
  return sql<MenuItem>(
    "select id, name, description, category, price_cents, active from menu_items order by active desc, category, name",
  );
}

async function attachItems(orders: Omit<Order, "items" | "total_cents">[]): Promise<Order[]> {
  if (orders.length === 0) return [];
  const ids = orders.map((order) => order.id);
  const items = await sql<OrderItem>(
    `select id, order_id, menu_item_id, name, unit_price_cents, quantity
     from order_items
     where order_id = any($1::int[])
     order by id`,
    [ids],
  );
  return orders.map((order) => {
    const orderItems = items.filter((item) => item.order_id === order.id);
    return {
      ...order,
      items: orderItems,
      total_cents: orderItems.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0),
    };
  });
}

const ORDER_SELECT = `
  select id, customer_name, phone, neighborhood, address, notes, payment_method, paid, status,
         delivery_date::text as delivery_date
  from orders
`;

export type RecentCustomer = {
  customer_name: string;
  phone: string;
  neighborhood: string;
  address: string;
};

export async function recentCustomers(): Promise<RecentCustomer[]> {
  await ready();
  return sql<RecentCustomer>(
    `select distinct on (case when phone <> '' then phone else customer_name end)
       customer_name, phone, neighborhood, address
     from orders
     where status <> 'cancelado'
     order by case when phone <> '' then phone else customer_name end, id desc
     limit 40`,
  );
}

export async function listOrders(date: string, status?: string, search?: string, unpaidOnly = false): Promise<Order[]> {
  await ready();
  const term = search?.trim() ?? "";
  const filters = ["delivery_date = $1::date"];
  const params: unknown[] = [date];
  if (status) {
    params.push(status);
    filters.push(`status = $${params.length}`);
  }
  if (unpaidOnly) filters.push("paid = false and status <> 'cancelado'");
  if (term) {
    params.push(`%${term}%`);
    filters.push(`(customer_name ilike $${params.length} or phone ilike $${params.length} or neighborhood ilike $${params.length} or address ilike $${params.length})`);
  }
  const rows = await sql<Omit<Order, "items" | "total_cents">>(
    `${ORDER_SELECT} where ${filters.join(" and ")} order by id desc`,
    params,
  );
  return attachItems(rows);
}

export async function searchOrdersOnOtherDays(date: string, search: string, status?: string): Promise<Order[]> {
  await ready();
  const term = search.trim();
  if (!term) return [];
  const filters = ["delivery_date <> $1::date"];
  const params: unknown[] = [date];
  if (status) {
    params.push(status);
    filters.push(`status = $${params.length}`);
  }
  params.push(`%${term}%`);
  filters.push(`(customer_name ilike $${params.length} or phone ilike $${params.length} or neighborhood ilike $${params.length} or address ilike $${params.length})`);
  const rows = await sql<Omit<Order, "items" | "total_cents">>(
    `${ORDER_SELECT} where ${filters.join(" and ")} order by delivery_date, id desc`,
    params,
  );
  return attachItems(rows);
}

export async function otherOrderDates(today: string): Promise<string[]> {
  await ready();
  const rows = await sql<{ delivery_date: string }>(
    `select distinct delivery_date::text as delivery_date
     from orders
     where delivery_date <> $1::date
     order by 1`,
    [today],
  );
  return rows.map((row) => row.delivery_date);
}

export async function getOrder(id: number): Promise<Order | null> {
  await ready();
  const rows = await sql<Omit<Order, "items" | "total_cents">>(
    `${ORDER_SELECT} where id = $1`,
    [id],
  );
  if (!rows[0]) return null;
  const [order] = await attachItems(rows);
  return order ?? null;
}

export async function productionForDate(date: string): Promise<ProductionLine[]> {
  await ready();
  return sql<ProductionLine>(
    `select oi.name, oi.category, sum(oi.quantity)::int as quantity
     from order_items oi
     join orders o on o.id = oi.order_id
     where o.delivery_date = $1::date and o.status <> 'cancelado'
     group by oi.name, oi.category
     order by oi.category, oi.name`,
    [date],
  );
}

export async function todaySnapshot() {
  await ready();
  const date = todayInBrazil();
  const [orders, production, businessName, sampleBanner, sampleData] = await Promise.all([
    listOrders(date),
    productionForDate(date),
    getBusinessName(),
    showSampleBanner(),
    hasSampleData(),
  ]);
  const active = orders.filter((order) => order.status !== "cancelado");
  const revenue = active.reduce((sum, order) => sum + order.total_cents, 0);
  const unpaid = active.filter((order) => !order.paid).reduce((sum, order) => sum + order.total_cents, 0);
  const meals = production
    .filter((line) => line.category.toLowerCase() === "marmita")
    .reduce((sum, line) => sum + line.quantity, 0);
  return { date, orders, production, businessName, sampleBanner, sampleData, revenue, unpaid, meals, activeCount: active.length };
}
