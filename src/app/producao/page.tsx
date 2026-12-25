import { Suspense } from "react";
import { io } from "next/cache";
import { DateNav } from "@/components/date-nav";
import { DateNotice } from "@/components/date-notice";
import { PageFallback } from "@/components/page-fallback";
import { ProductionActions } from "@/components/production-actions";
import { formatLongDate, productionSheetText, readDay, todayInBrazil } from "@/lib/format";
import { productionForDate } from "@/lib/queries";

export default function ProductionPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>;
}) {
  return (
    <Suspense fallback={<PageFallback label="Montando a produção..." />}>
      <ProductionSheet searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductionSheet({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  await io();
  const { data } = await searchParams;
  const { day: date, invalid } = readDay(data, todayInBrazil());
  const lines = await productionForDate(date);
  const groups = new Map<string, typeof lines>();
  for (const line of lines) {
    const current = groups.get(line.category) ?? [];
    current.push(line);
    groups.set(line.category, current);
  }
  const meals = lines.filter((line) => line.category.toLowerCase() === "marmita").reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div>
      <h1 className="font-heading text-3xl text-orange-950">Folha de produção</h1>
      <p className="mt-1 mb-4 text-sm text-stone-600">
        Soma de tudo que precisa sair da cozinha neste dia, sem os pedidos cancelados. {meals} marmita{meals === 1 ? "" : "s"} no total.
      </p>
      <DateNotice invalid={invalid} />
      <DateNav date={date} path="/producao" />
      {lines.length === 0 ? null : <ProductionActions text={productionSheetText(formatLongDate(date), lines, meals)} />}
      {lines.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
          Ainda não há produção neste dia. Os totais aparecem quando os pedidos forem lançados.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {[...groups.entries()].map(([category, items]) => (
            <section key={category} className="rounded-2xl border border-orange-900/10 bg-white p-4">
              <h2 className="font-heading text-xl text-orange-950">{category}</h2>
              <ul className="mt-3">
                {items.map((item) => (
                  <li key={item.name} className="flex items-center justify-between border-b border-stone-100 py-2 last:border-0">
                    <span>{item.name}</span>
                    <strong className="text-lg text-orange-950">{item.quantity}</strong>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
