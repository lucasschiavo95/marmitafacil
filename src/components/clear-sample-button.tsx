"use client";

import { clearSampleData } from "@/lib/kitchen-actions";
import { Button } from "@/components/ui/button";

export function ClearSampleButton() {
  return (
    <form
      action={clearSampleData}
      onSubmit={(event) => {
        if (!window.confirm("Limpar os pedidos e o cardápio de exemplo? Isso não pode ser desfeito.")) {
          event.preventDefault();
        }
      }}
    >
      <Button type="submit" variant="secondary" className="h-10">
        Limpar exemplo
      </Button>
    </form>
  );
}
