"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function SheetActions({
  text,
  printLabel,
  copyLabel,
  copiedLabel,
}: {
  text: string;
  printLabel: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mb-4 flex flex-wrap gap-2 print:hidden">
      <Button type="button" className="h-10 bg-orange-900 text-orange-50 hover:bg-orange-800" onClick={() => window.print()}>
        {printLabel}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-10"
        onClick={async () => {
          setError(null);
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {
            setError("Não foi possível copiar. Selecione o texto da folha.");
          }
        }}
      >
        {copied ? copiedLabel : copyLabel}
      </Button>
      {error ? <p className="w-full text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
