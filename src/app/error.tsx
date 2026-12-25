"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-heading text-3xl text-orange-950">Não deu para abrir esta tela</h1>
      <p className="mt-2 text-sm text-stone-600">
        Não foi possível concluir esta ação. Tente de novo. Se continuar, atualize a página.
      </p>
      <Button className="mt-4" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
