"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateOrderStatus } from "@/lib/actions";
import type { OrderStatus } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function DeliveryActions({ orderId, status }: { orderId: number; status: OrderStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function move(next: OrderStatus) {
    setError(null);
    start(async () => {
      const result = await updateOrderStatus(orderId, next);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {status !== "saiu" ? (
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => move("saiu")}>
          Saiu para entrega
        </Button>
      ) : null}
      <Button type="button" size="sm" disabled={pending} onClick={() => move("entregue")} className="bg-orange-900 text-orange-50 hover:bg-orange-800">
        Marcar entregue
      </Button>
      {error ? <p className="w-full text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
