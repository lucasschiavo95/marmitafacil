export const ORDER_STATUSES = ["novo", "preparo", "saiu", "entregue", "cancelado"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  novo: "Novo",
  preparo: "Em preparo",
  saiu: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const PAYMENT_METHODS = ["pix", "dinheiro", "cartao"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABEL: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
};

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: "preparo",
  preparo: "saiu",
  saiu: "entregue",
};

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

export const MENU_CATEGORIES = ["Marmita", "Bebida", "Sobremesa", "Outro"] as const;

export function normalizeCategory(value: string): string {
  const trimmed = value.trim();
  const match = MENU_CATEGORIES.find((category) => category.toLowerCase() === trimmed.toLowerCase());
  return match ?? (trimmed || "Marmita");
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function shiftDay(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function canChangeOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return from !== "cancelado" && from !== to;
}

export function readDay(value: string | undefined, fallback: string): { day: string; invalid: boolean } {
  if (!value) return { day: fallback, invalid: false };
  if (isIsoDate(value)) return { day: value, invalid: false };
  return { day: fallback, invalid: true };
}

export function menuNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}

export function parseQuantity(value: unknown): number | null {
  const raw = String(value ?? "").trim();
  if (raw === "") return 0;
  if (!/^\d{1,2}$/.test(raw)) return null;
  const quantity = Number(raw);
  return quantity <= 99 ? quantity : null;
}

export const FIELD_LIMITS = {
  customerName: 80,
  phone: 30,
  neighborhood: 60,
  address: 160,
  notes: 400,
  menuName: 80,
  description: 240,
  businessName: 80,
} as const;

export function customerError(customer: {
  customerName: string;
  phone: string;
  neighborhood: string;
  address: string;
  notes: string;
  payment: string;
  deliveryDate: string;
}): string | null {
  if (customer.customerName.length < 2) return "Informe o nome do cliente.";
  if (customer.customerName.length > FIELD_LIMITS.customerName) return "O nome do cliente está longo demais.";
  if (customer.phone && digitsOnly(customer.phone).length < 10) {
    return "Informe o WhatsApp com DDD, como 11 98888-1234.";
  }
  if (customer.phone.length > FIELD_LIMITS.phone) return "O WhatsApp está longo demais.";
  if (customer.neighborhood.length > FIELD_LIMITS.neighborhood) return "O bairro está longo demais.";
  if (customer.address.length > FIELD_LIMITS.address) return "O endereço está longo demais.";
  if (customer.notes.length > FIELD_LIMITS.notes) return "A observação está longa demais.";
  if (!isPaymentMethod(customer.payment)) return "Escolha a forma de pagamento.";
  if (!isIsoDate(customer.deliveryDate)) return "Informe uma data de entrega válida.";
  return null;
}

function categoryRank(category: string): number {
  const index = MENU_CATEGORIES.indexOf(category as (typeof MENU_CATEGORIES)[number]);
  return index === -1 ? MENU_CATEGORIES.length : index;
}

export function groupByCategory<T extends { category: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const current = groups.get(item.category) ?? [];
    current.push(item);
    groups.set(item.category, current);
  }
  return [...groups.entries()].sort(
    ([left], [right]) => categoryRank(left) - categoryRank(right) || left.localeCompare(right, "pt-BR"),
  );
}

export function deliverySheetText(
  dateLabel: string,
  orders: {
    neighborhood: string;
    customer_name: string;
    address: string;
    phone: string;
    notes: string;
    paid: boolean;
    total_cents: number;
    items: { quantity: number; name: string }[];
  }[],
): string {
  const groups = new Map<string, typeof orders>();
  for (const order of orders) {
    const key = order.neighborhood || "Sem bairro";
    const current = groups.get(key) ?? [];
    current.push(order);
    groups.set(key, current);
  }
  const body = [...groups.entries()]
    .map(([neighborhood, items]) => {
      const lines = items.map((order) => {
        const meal = order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ");
        const pay = order.paid ? "pago" : `cobrar ${formatBRL(order.total_cents)}`;
        return [
          order.customer_name,
          order.address || "Endereço não informado",
          order.phone,
          meal,
          order.notes ? `Observação: ${order.notes}` : "",
          pay,
        ]
          .filter(Boolean)
          .join("\n");
      });
      return [neighborhood, ...lines].join("\n\n");
    })
    .join("\n\n");
  return [`Entregas de ${dateLabel}`, body].filter(Boolean).join("\n\n");
}

export function productionSheetText(
  dateLabel: string,
  lines: { category: string; name: string; quantity: number }[],
  meals: number,
): string {
  const body = groupByCategory(lines)
    .map(([category, items]) => [category, ...items.map((item) => `${item.quantity}× ${item.name}`)].join("\n"))
    .join("\n\n");
  return [`Produção de ${dateLabel}`, `${meals} marmita${meals === 1 ? "" : "s"}`, body].filter(Boolean).join("\n\n");
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function todayInBrazil(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatLongDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const formatted = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function whatsappHref(phone: string): string | null {
  const digits = digitsOnly(phone);
  if (digits.length < 10) return null;
  const withCountry = digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${withCountry}`;
}

export function parsePriceToCents(value: string): number | null {
  const raw = value.trim().replace(/\s/g, "").replace("R$", "");
  if (!raw) return null;
  let normalized = raw;
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+\.\d{1,2}$/.test(raw)) {
    normalized = raw;
  } else {
    normalized = raw.replace(/\./g, "");
  }
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}
