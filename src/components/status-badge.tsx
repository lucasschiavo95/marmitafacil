import { Badge } from "@/components/ui/badge";
import { STATUS_LABEL, type OrderStatus } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONE: Record<OrderStatus, string> = {
  novo: "bg-amber-100 text-amber-950",
  preparo: "bg-orange-100 text-orange-950",
  saiu: "bg-sky-100 text-sky-950",
  entregue: "bg-emerald-100 text-emerald-950",
  cancelado: "bg-stone-200 text-stone-700",
};

export function StatusBadge({ status, large = false }: { status: OrderStatus; large?: boolean }) {
  return (
    <Badge variant="secondary" className={cn("border-0", large ? "h-8 px-3 text-sm" : "", TONE[status])}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
