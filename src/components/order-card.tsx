import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { formatBRL, formatShortDate, PAYMENT_LABEL, type OrderStatus } from "@/lib/format";
import type { Order } from "@/lib/queries";

export function OrderCard({ order, showDate = false }: { order: Order; showDate?: boolean }) {
  const items = order.items.map((item) => `${item.quantity}× ${item.name}`).join(" · ");
  return (
    <Link
      href={`/pedidos/${order.id}`}
      className="block rounded-2xl border border-orange-900/10 bg-white p-4 shadow-sm transition hover:border-orange-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-stone-900">{order.customer_name}</p>
          <p className="text-sm text-stone-600">
            {showDate ? `${formatShortDate(order.delivery_date)} · ` : null}
            {order.neighborhood || "Sem bairro"} · {PAYMENT_LABEL[order.payment_method] ?? order.payment_method}
            {order.paid ? " · pago" : " · a receber"}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={order.status as OrderStatus} />
          <p className="text-sm font-semibold text-orange-950">{formatBRL(order.total_cents)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-stone-700">{items || "Sem itens"}</p>
      {order.notes ? <p className="mt-1 text-sm font-medium text-orange-950">Observação: {order.notes}</p> : null}
    </Link>
  );
}
