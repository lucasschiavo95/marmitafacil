import { revalidatePath } from "next/cache";

export type ActionState = { error?: string; ok?: boolean };

export function refreshAll() {
  revalidatePath("/");
  revalidatePath("/pedidos");
  revalidatePath("/producao");
  revalidatePath("/entregas");
  revalidatePath("/cardapio");
}

export function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}
