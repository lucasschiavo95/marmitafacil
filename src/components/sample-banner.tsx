import { clearSampleData, dismissSampleBanner } from "@/lib/kitchen-actions";
import { Button } from "@/components/ui/button";

export function SampleBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
      <p>
        {compact
          ? "Ainda há pedidos e itens de exemplo. Limpe quando quiser começar com a sua marmitaria."
          : (
            <>
              Estes pedidos e este cardápio são <strong>dados de exemplo</strong> da Cozinha da Lapa, para você ver o sistema funcionando.
            </>
          )}
      </p>
      <div className="flex flex-wrap gap-2">
        {compact ? null : (
          <form action={dismissSampleBanner}>
            <Button type="submit" variant="outline" className="h-10">
              Entendi
            </Button>
          </form>
        )}
        <form action={clearSampleData}>
          <Button type="submit" variant="secondary" className="h-10">
            Limpar exemplo
          </Button>
        </form>
      </div>
    </div>
  );
}
