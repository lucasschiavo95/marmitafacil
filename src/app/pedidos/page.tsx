import Link from "next/link";
import { Suspense } from "react";
import { OrderCard } from "@/components/order-card";
import { PageFallback } from "@/components/page-fallback";
import { buttonVariants } from "@/components/ui/button";
import { isOrderStatus, STATUS_LABEL, todayInBrazil } from "@/lib/format";
import { listOrders } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { io } from "next/cache";

const FILTERS = ["todos", "novo", "preparo", "saiu", "entregue", "cancelado"] as const;

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<PageFallback label="Carregando pedidos..." />}>
      <OrdersList searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersList({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await io();
  const { status } = await searchParams;
  const filter = status && isOrderStatus(status) ? status : undefined;
  const orders = await listOrders(todayInBrazil(), filter);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl text-orange-950">Pedidos de hoje</h1>
          <p className="mt-1 text-sm text-stone-600">Toque em um pedido para mudar o status ou marcar o pagamento.</p>
        </div>
        <Link href="/pedidos/novo" className={cn(buttonVariants(), "h-10 bg-orange-900 px-4 text-orange-50 hover:bg-orange-800")}>
          Novo pedido
        </Link>
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => {
          const href = item === "todos" ? "/pedidos" : `/pedidos?status=${item}`;
          const active = item === "todos" ? !filter : filter === item;
          return (
            <Link
              key={item}
              href={href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm whitespace-nowrap",
                active ? "bg-orange-900 text-orange-50" : "bg-white text-stone-700 ring-1 ring-orange-900/10",
              )}
            >
              {item === "todos" ? "Todos" : STATUS_LABEL[item]}
            </Link>
          );
        })}
      </div>
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
          Nenhum pedido neste filtro. Lance o primeiro pedido do dia para a cozinha e a entrega acompanharem.
        </p>
      ) : (
        <div className="grid gap-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
