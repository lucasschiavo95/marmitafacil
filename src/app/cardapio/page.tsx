import { Suspense } from "react";
import { MenuManager } from "@/components/menu-manager";
import { PageFallback } from "@/components/page-fallback";
import { getBusinessName, hasSampleData, listMenuItems } from "@/lib/queries";
import { SampleBanner } from "@/components/sample-banner";

export default function MenuPage() {
  return (
    <Suspense fallback={<PageFallback label="Abrindo o cardápio..." />}>
      <MenuScreen />
    </Suspense>
  );
}

async function MenuScreen() {
  const [items, businessName, sampleData] = await Promise.all([listMenuItems(), getBusinessName(), hasSampleData()]);
  return (
    <div>
      {sampleData ? <SampleBanner compact /> : null}
      <h1 className="font-heading text-3xl text-orange-950">Cardápio</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">
        O que estiver pausado some do novo pedido, mas continua nos pedidos já lançados.
      </p>
      <MenuManager items={items} businessName={businessName} />
    </div>
  );
}
