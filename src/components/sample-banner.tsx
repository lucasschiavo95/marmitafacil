import { clearSampleData, dismissSampleBanner } from "@/lib/actions";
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
            <Button type="submit" variant="outline" size="sm">
              Entendi
            </Button>
          </form>
        )}
        <form action={clearSampleData}>
          <Button type="submit" variant="secondary" size="sm">
            Limpar exemplo
          </Button>
        </form>
      </div>
    </div>
  );
}
