import { Suspense } from "react";
import { io } from "next/cache";
import { OrderForm } from "@/components/order-form";
import { PageFallback } from "@/components/page-fallback";
import { todayInBrazil } from "@/lib/format";
import { listMenuItems, recentCustomers } from "@/lib/queries";

export default function NewOrderPage() {
  return (
    <Suspense fallback={<PageFallback label="Abrindo o pedido..." />}>
      <NewOrder />
    </Suspense>
  );
}

async function NewOrder() {
  await io();
  const [items, customers] = await Promise.all([listMenuItems(true), recentCustomers()]);
  return (
    <div>
      <h1 className="font-heading text-3xl text-orange-950">Novo pedido</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">
        Copie o que o cliente pediu no WhatsApp. O total atualiza na hora, e a produção segue a data da entrega.
      </p>
      <OrderForm items={items} customers={customers} today={todayInBrazil()} />
    </div>
  );
}
