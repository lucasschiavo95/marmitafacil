import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { DateNav } from "@/components/date-nav";
import { DateNotice } from "@/components/date-notice";
import { DeliveryActions } from "@/components/delivery-actions";
import { PageFallback } from "@/components/page-fallback";
import { StatusBadge } from "@/components/status-badge";
import { SheetActions } from "@/components/sheet-actions";
import { deliverySheetText, formatBRL, formatLongDate, readDay, todayInBrazil, whatsappHref } from "@/lib/format";
import { listOrders } from "@/lib/queries";

export default function DeliveriesPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>;
}) {
  return (
    <Suspense fallback={<PageFallback label="Organizando as entregas..." />}>
      <DeliveryBoard searchParams={searchParams} />
    </Suspense>
  );
}

async function DeliveryBoard({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  await io();
  const { data } = await searchParams;
  const { day, invalid } = readDay(data, todayInBrazil());
  const dayOrders = await listOrders(day);
  const orders = dayOrders.filter(
    (order) => order.status === "preparo" || order.status === "saiu" || order.status === "novo",
  );
  const delivered = dayOrders.filter((order) => order.status === "entregue");
  const groups = new Map<string, typeof orders>();
  for (const order of orders) {
    const key = order.neighborhood || "Sem bairro";
    const current = groups.get(key) ?? [];
    current.push(order);
    groups.set(key, current);
  }

  return (
    <div>
      <h1 className="font-heading text-3xl text-orange-950">Entregas</h1>
      <p className="mt-1 mb-4 text-sm text-stone-600">
        Pedidos agrupados por bairro. Abra o WhatsApp do cliente e marque quando sair ou quando for entregue.
      </p>
      <DateNotice invalid={invalid} />
      <DateNav date={day} path="/entregas" />
      {orders.length > 0 ? (
        <SheetActions
          text={deliverySheetText(formatLongDate(day), orders)}
          printLabel="Imprimir entregas"
          copyLabel="Copiar entregas"
          copiedLabel="Entregas copiadas"
        />
      ) : null}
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
                {items.map((order) => (
                  <DeliveryCard key={order.id} order={order} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {delivered.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-2 font-heading text-xl text-orange-950">Já entregues</h2>
          <p className="mb-3 text-sm text-stone-600">O pedido continua aqui depois da entrega. Se ainda não foi pago, o valor segue em aberto.</p>
          <div className="grid gap-3">
            {delivered.map((order) => (
              <DeliveryCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function DeliveryCard({ order }: { order: Awaited<ReturnType<typeof listOrders>>[number] }) {
  const whatsapp = whatsappHref(order.phone);
  const payment = order.paid ? "pago" : order.status === "entregue" ? "ainda a receber" : "cobrar na entrega";
  return (
    <article className="rounded-2xl border border-orange-900/10 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link href={`/pedidos/${order.id}`} className="inline-flex min-h-10 items-center font-medium text-stone-900 hover:underline">
            {order.customer_name}
          </Link>
          <p className="text-sm text-stone-600">{order.address || "Endereço não informado"}</p>
          <p className="text-sm text-stone-600">{formatBRL(order.total_cents)} · {payment}</p>
          {order.notes ? <p className="mt-1 text-sm font-medium text-orange-950">Observação: {order.notes}</p> : null}
        </div>
        <StatusBadge status={order.status} />
      </div>
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center text-sm font-medium text-orange-900 hover:underline">
          Chamar no WhatsApp
        </a>
      ) : null}
      <DeliveryActions orderId={order.id} status={order.status} />
    </article>
  );
}
