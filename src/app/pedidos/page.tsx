import Link from "next/link";
import { Suspense } from "react";
import { DateNav } from "@/components/date-nav";
import { OrderCard } from "@/components/order-card";
import { PageFallback } from "@/components/page-fallback";
import { buttonVariants } from "@/components/ui/button";
import { isOrderStatus, readDay, STATUS_LABEL, todayInBrazil } from "@/lib/format";
import { DateNotice } from "@/components/date-notice";
import { listOrders, searchOrdersOnOtherDays } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { io } from "next/cache";

const FILTERS = ["todos", "novo", "preparo", "saiu", "entregue", "cancelado"] as const;

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; data?: string; q?: string; receber?: string }>;
}) {
  return (
    <Suspense fallback={<PageFallback label="Carregando pedidos..." />}>
      <OrdersList searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; data?: string; q?: string; receber?: string }>;
}) {
  await io();
  const { status, data, q, receber } = await searchParams;
  const filter = status && isOrderStatus(status) ? status : undefined;
  const unpaidOnly = receber === "1";
  const { day, invalid } = readDay(data, todayInBrazil());
  const search = q?.trim() ?? "";
  const orders = await listOrders(day, filter, search, unpaidOnly);
  const otherDayOrders = search ? await searchOrdersOnOtherDays(day, search, filter) : [];

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl text-orange-950">Pedidos</h1>
          <p className="mt-1 text-sm text-stone-600">Toque em um pedido para mudar o status, corrigir os dados ou marcar o pagamento.</p>
        </div>
        <Link href="/pedidos/novo" className={cn(buttonVariants(), "h-10 bg-orange-900 px-4 text-orange-50 hover:bg-orange-800")}>
          Novo pedido
        </Link>
      </div>
      <DateNotice invalid={invalid} />
      <DateNav date={day} path="/pedidos" extra={{ status: filter, q: search || undefined, receber: unpaidOnly ? "1" : undefined }} />
      <form action="/pedidos" className="mb-4 flex gap-2">
        <input type="hidden" name="data" value={day} />
        {filter ? <input type="hidden" name="status" value={filter} /> : null}
        {unpaidOnly ? <input type="hidden" name="receber" value="1" /> : null}
        <input
          name="q"
          defaultValue={search}
          placeholder="Buscar nome, WhatsApp, bairro ou endereço"
          className="h-10 min-w-0 flex-1 rounded-lg border border-orange-900/15 bg-white px-3 text-sm"
        />
        <button type="submit" className="h-10 rounded-lg bg-white px-3 text-sm font-medium text-orange-950 ring-1 ring-orange-900/10">
          Buscar
        </button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const params = new URLSearchParams({ data: day });
          if (item !== "todos") params.set("status", item);
          if (search) params.set("q", search);
          if (unpaidOnly) params.set("receber", "1");
          const active = item === "todos" ? !filter : filter === item;
          return (
            <Link
              key={item}
              href={`/pedidos?${params.toString()}`}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full px-3 py-2 text-sm whitespace-nowrap",
                active ? "bg-orange-900 text-orange-50" : "bg-white text-stone-700 ring-1 ring-orange-900/10",
              )}
            >
              {item === "todos" ? "Todos" : STATUS_LABEL[item]}
            </Link>
          );
        })}
      </div>
      <div className="mb-4">
        <Link
          href={(() => {
            const params = new URLSearchParams({ data: day });
            if (filter) params.set("status", filter);
            if (search) params.set("q", search);
            if (!unpaidOnly) params.set("receber", "1");
            return `/pedidos?${params.toString()}`;
          })()}
          className={cn(
            "inline-flex min-h-10 items-center rounded-full px-3 py-2 text-sm",
            unpaidOnly ? "bg-orange-900 text-orange-50" : "bg-white text-stone-700 ring-1 ring-orange-900/10",
          )}
        >
          Só a receber
        </Link>
      </div>
      {unpaidOnly ? (
        <p className="mb-4 text-sm text-stone-600">Mostrando só os pedidos a receber deste dia.</p>
      ) : null}
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
          {search
            ? "Nenhum pedido com essa busca neste dia."
            : unpaidOnly
              ? "Nenhum pedido a receber neste dia."
              : "Nenhum pedido neste dia ou neste filtro. Lance o pedido para a cozinha e a entrega acompanharem."}
        </p>
      ) : (
        <div className="grid gap-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
      {otherDayOrders.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 font-heading text-xl text-orange-950">Encontrado em outro dia</h2>
          <div className="grid gap-3">
            {otherDayOrders.map((order) => (
              <OrderCard key={order.id} order={order} showDate />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
