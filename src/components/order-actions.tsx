"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderPaid, updateOrderStatus } from "@/lib/actions";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function OrderActions({
  orderId,
  status,
  paid,
}: {
  orderId: number;
  status: OrderStatus;
  paid: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(task: () => Promise<{ error?: string }>) {
    setError(null);
    start(async () => {
      const result = await task();
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ORDER_STATUSES.filter((item) => item !== status).map((item) => (
          <Button
            key={item}
            type="button"
            variant={item === "cancelado" ? "destructive" : "outline"}
            disabled={pending}
            onClick={() => run(() => updateOrderStatus(orderId, item))}
          >
            {STATUS_LABEL[item]}
          </Button>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() => run(() => setOrderPaid(orderId, !paid))}
      >
        {paid ? "Marcar como a receber" : "Marcar como pago"}
      </Button>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
