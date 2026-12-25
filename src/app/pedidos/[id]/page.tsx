import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/order-actions";
import { OrderEdit } from "@/components/order-edit";
import { PageFallback } from "@/components/page-fallback";
import { StatusBadge } from "@/components/status-badge";
import { formatBRL, formatLongDate, PAYMENT_LABEL, whatsappHref } from "@/lib/format";
import { getOrder, listMenuItems } from "@/lib/queries";

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback label="Abrindo o pedido..." />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();
  const order = await getOrder(orderId);
  if (!order) notFound();
  const menu = await listMenuItems();
  const whatsapp = whatsappHref(order.phone);
  const locked = order.status === "cancelado";

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/pedidos?data=${order.delivery_date}`} className="inline-flex min-h-10 items-center text-sm font-medium text-orange-900 underline-offset-4 hover:underline">
        Voltar aos pedidos
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl text-orange-950">{order.customer_name}</h1>
          <p className="text-sm text-stone-600">Pedido #{order.id} · {formatLongDate(order.delivery_date)}</p>
        </div>
        <StatusBadge status={order.status} large />
      </div>

      <section className="mt-5 space-y-2 rounded-2xl border border-orange-900/10 bg-white p-4 text-sm text-stone-700">
        <p><strong>Bairro:</strong> {order.neighborhood || "não informado"}</p>
        <p><strong>Endereço:</strong> {order.address || "não informado"}</p>
        <p><strong>WhatsApp:</strong> {order.phone || "não informado"}</p>
        <p><strong>Pagamento:</strong> {PAYMENT_LABEL[order.payment_method] ?? order.payment_method} · {order.paid ? "pago" : "a receber"}</p>
        {order.notes ? <p><strong>Observações:</strong> {order.notes}</p> : null}
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center font-medium text-orange-900 underline-offset-4 hover:underline">
            Abrir conversa no WhatsApp
          </a>
        ) : null}
      </section>

      <section className="mt-4 rounded-2xl border border-orange-900/10 bg-white p-4">
        <h2 className="font-heading text-xl text-orange-950">Itens</h2>
        <ul className="mt-3 space-y-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between text-sm">
              <span>{item.quantity}× {item.name}</span>
              <span>{formatBRL(item.unit_price_cents * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-stone-100 pt-3 font-semibold text-orange-950">
          <span>Total</span>
          <span>{formatBRL(order.total_cents)}</span>
        </p>
      </section>

      <section className="mt-4 rounded-2xl border border-orange-900/10 bg-white p-4">
        <h2 className="mb-3 font-heading text-xl text-orange-950">Atualizar pedido</h2>
        {locked ? (
          <p className="text-sm text-stone-700">Este pedido foi cancelado e não pode mais ser alterado.</p>
        ) : (
          <OrderActions orderId={order.id} status={order.status} paid={order.paid} />
        )}
      </section>

      {locked ? null : (
        <OrderEdit
          key={order.items.map((item) => `${item.id}:${item.quantity}`).join("|")}
          order={order}
          menu={menu}
        />
      )}
    </div>
  );
}
