"use client";

import { SheetActions } from "@/components/sheet-actions";

export function ProductionActions({ text }: { text: string }) {
  return <SheetActions text={text} printLabel="Imprimir folha" copyLabel="Copiar folha" copiedLabel="Folha copiada" />;
}
