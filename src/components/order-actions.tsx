"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderPaid, updateOrderStatus } from "@/lib/actions";
import { NEXT_STATUS, ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/format";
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
  const next = NEXT_STATUS[status];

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
      {next ? (
        <Button
          type="button"
          disabled={pending}
          className="h-10 bg-orange-900 text-orange-50 hover:bg-orange-800"
          onClick={() => run(() => updateOrderStatus(orderId, next))}
        >
          {pending ? "Salvando..." : `Avançar para ${STATUS_LABEL[next]}`}
        </Button>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {ORDER_STATUSES.filter((item) => item !== status && item !== next).map((item) => (
          <Button
            key={item}
            type="button"
            variant={item === "cancelado" ? "destructive" : "outline"}
            className="h-10"
            disabled={pending}
            onClick={() => {
              if (item === "cancelado" && !window.confirm("Cancelar este pedido? Ele sai da produção e das entregas.")) return;
              run(() => updateOrderStatus(orderId, item));
            }}
          >
            {STATUS_LABEL[item]}
          </Button>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        className="h-10"
        disabled={pending}
        onClick={() => run(() => setOrderPaid(orderId, !paid))}
      >
        {paid ? "Marcar como não pago" : "Marcar como pago"}
      </Button>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
