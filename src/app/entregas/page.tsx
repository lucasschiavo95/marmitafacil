import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { PageFallback } from "@/components/page-fallback";
import { StatusBadge } from "@/components/status-badge";
import { formatBRL, todayInBrazil, whatsappHref } from "@/lib/format";
import { listOrders } from "@/lib/queries";

export default function DeliveriesPage() {
  return (
    <Suspense fallback={<PageFallback label="Organizando as entregas..." />}>
      <DeliveryBoard />
    </Suspense>
  );
}

async function DeliveryBoard() {
  await io();
  const orders = (await listOrders(todayInBrazil())).filter(
    (order) => order.status === "preparo" || order.status === "saiu" || order.status === "novo",
  );
  const groups = new Map<string, typeof orders>();
  for (const order of orders) {
    const key = order.neighborhood || "Sem bairro";
    const current = groups.get(key) ?? [];
    current.push(order);
    groups.set(key, current);
  }

  return (
    <div>
      <h1 className="font-heading text-3xl text-orange-950">Entregas de hoje</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">
        Pedidos agrupados por bairro. Abra o WhatsApp do cliente e marque quando sair ou quando for entregue.
      </p>
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
          Nenhuma entrega pendente. Os pedidos novos, em preparo ou a caminho aparecem aqui.
        </p>
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([neighborhood, items]) => (
            <section key={neighborhood}>
              <h2 className="mb-2 font-heading text-xl text-orange-950">{neighborhood}</h2>
              <div className="grid gap-3">
                {items.map((order) => {
                  const whatsapp = whatsappHref(order.phone);
                  return (
                    <article key={order.id} className="rounded-2xl border border-orange-900/10 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link href={`/pedidos/${order.id}`} className="font-medium text-stone-900 hover:underline">
                            {order.customer_name}
                          </Link>
                          <p className="text-sm text-stone-600">{order.address || "Endereço não informado"}</p>
                          <p className="text-sm text-stone-600">{formatBRL(order.total_cents)} · {order.paid ? "pago" : "cobrar na entrega"}</p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>
                      {whatsapp ? (
                        <a href={whatsapp} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-orange-900 hover:underline">
                          Chamar no WhatsApp
                        </a>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
