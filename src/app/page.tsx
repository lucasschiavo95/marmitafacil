import Link from "next/link";
import { Suspense } from "react";
import { OrderCard } from "@/components/order-card";
import { PageFallback } from "@/components/page-fallback";
import { SampleBanner } from "@/components/sample-banner";
import { buttonVariants } from "@/components/ui/button";
import { formatBRL, formatLongDate, formatShortDate } from "@/lib/format";
import { hasActiveMenu, otherOrderDates, todaySnapshot } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <TodayBoard />
    </Suspense>
  );
}

async function TodayBoard() {
  const data = await todaySnapshot();
  const [otherDates, menuReady] = await Promise.all([otherOrderDates(data.date), hasActiveMenu()]);
  const pending = data.orders.filter((order) => order.status === "novo" || order.status === "preparo" || order.status === "saiu");

  return (
    <div>
      {data.sampleData ? <SampleBanner compact={!data.sampleBanner} /> : null}
      {!menuReady ? (
        <p className="mb-5 rounded-2xl border border-orange-900/10 bg-white px-4 py-3 text-sm text-stone-700">
          O cardápio ainda está vazio.{" "}
          <Link href="/cardapio" className="font-medium text-orange-900 underline-offset-4 hover:underline">
            Cadastre as marmitas
          </Link>{" "}
          antes de lançar o primeiro pedido.
        </p>
      ) : null}
      {otherDates.length > 0 ? (
        <p className="mb-5 rounded-2xl border border-orange-900/10 bg-white px-4 py-3 text-sm text-stone-700">
          Há pedidos em outro dia.{" "}
          {otherDates.map((day, index) => (
            <span key={day}>
              {index > 0 ? " · " : null}
              <Link href={`/pedidos?data=${day}`} className="font-medium text-orange-900 underline-offset-4 hover:underline">
                Ver pedidos de {formatShortDate(day)}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-stone-600">{formatLongDate(data.date)}</p>
          <h1 className="font-heading text-3xl text-orange-950">O dia da cozinha</h1>
          <p className="mt-1 max-w-xl text-sm text-stone-600">
            Lance o pedido que chegou no WhatsApp, veja quantas marmitas produzir e acompanhe o que ainda falta entregar.
          </p>
        </div>
        {menuReady ? (
          <Link href="/pedidos/novo" className={cn(buttonVariants(), "h-10 bg-orange-900 px-4 text-orange-50 hover:bg-orange-800")}>
            Novo pedido
          </Link>
        ) : (
          <Link href="/cardapio" className={cn(buttonVariants(), "h-10 bg-orange-900 px-4 text-orange-50 hover:bg-orange-800")}>
            Cadastrar cardápio
          </Link>
        )}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Pedidos de hoje" value={String(data.activeCount)} />
        <Kpi label="Marmitas a produzir" value={String(data.meals)} hint="Sem bebidas e sobremesas" />
        <Kpi label="Faturamento do dia" value={formatBRL(data.revenue)} />
        <Link href="/pedidos?receber=1" className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-900">
          <Kpi label="Ainda a receber" value={formatBRL(data.unpaid)} hint="Inclui entregas ainda não pagas" />
        </Link>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-xl text-orange-950">Ainda falta entregar</h2>
            <Link href="/pedidos" className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-orange-900 underline-offset-4 hover:underline">
              Ver todos
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
              Nenhum pedido esperando entrega. Quando chegar uma mensagem, lance aqui para não perder quantidade nem endereço.
            </p>
          ) : (
            <div className="grid gap-3">
              {pending.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-xl text-orange-950">Produção</h2>
            <Link href="/producao" className="inline-flex min-h-10 items-center text-sm font-medium text-orange-900 underline-offset-4 hover:underline">
              Folha completa
            </Link>
          </div>
          {data.production.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
              A produção aparece assim que houver pedidos para hoje.
            </p>
          ) : (
            <ul className="rounded-2xl border border-orange-900/10 bg-white p-4">
              {data.production.map((line) => (
                <li key={`${line.category}-${line.name}`} className="flex items-center justify-between border-b border-stone-100 py-2 last:border-0">
                  <span className="text-sm text-stone-800">{line.name}</span>
                  <strong className="text-orange-950">{line.quantity}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-orange-900/10 bg-white p-4">
      <p className="text-sm text-stone-600">{label}</p>
      <p className="mt-1 font-heading text-2xl text-orange-950">{value}</p>
      {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
    </div>
  );
}
