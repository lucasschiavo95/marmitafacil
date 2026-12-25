"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveBusinessName, saveMenuItem, setMenuItemActive, type ActionState } from "@/lib/actions";
import { formatBRL, MENU_CATEGORIES } from "@/lib/format";
import type { MenuItem } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

export function MenuManager({ items, businessName }: { items: MenuItem[]; businessName: string }) {
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [state, action, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await saveMenuItem(prev, formData);
    if (result.ok) {
      setEditing(null);
      setFormVersion((current) => current + 1);
    }
    return result;
  }, initial);
  const [nameState, nameAction, namePending] = useActionState(saveBusinessName, initial);
  const router = useRouter();
  const [toggling, start] = useTransition();

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-4">
        <form action={nameAction} className="space-y-3 rounded-2xl border border-orange-900/10 bg-white p-4">
          <h2 className="font-heading text-xl text-orange-950">Nome da marmitaria</h2>
          <Input key={businessName} name="business_name" defaultValue={businessName} className="h-10" />
          {nameState.error ? <p className="text-sm text-red-700">{nameState.error}</p> : null}
          {nameState.ok ? <p className="text-sm text-emerald-800">Nome salvo.</p> : null}
          <Button type="submit" disabled={namePending}>
            {namePending ? "Salvando..." : "Salvar nome"}
          </Button>
        </form>

        <form key={`${editing?.id ?? "new"}-${formVersion}`} action={action} noValidate className="space-y-3 rounded-2xl border border-orange-900/10 bg-white p-4">
          <h2 className="font-heading text-xl text-orange-950">{editing ? "Editar item" : "Novo item"}</h2>
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" defaultValue={editing?.name ?? ""} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="category">Categoria</Label>
            <select
              id="category"
              name="category"
              defaultValue={editing?.category ?? "Marmita"}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              {MENU_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
              {editing && !MENU_CATEGORIES.includes(editing.category as (typeof MENU_CATEGORIES)[number]) ? (
                <option value={editing.category}>{editing.category}</option>
              ) : null}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="price">Preço</Label>
            <Input
              id="price"
              name="price"
              defaultValue={editing ? (editing.price_cents / 100).toFixed(2).replace(".", ",") : ""}
              placeholder="Exemplo: 22,00"
              className="h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Descrição</Label>
            <Textarea id="description" name="description" defaultValue={editing?.description ?? ""} />
          </div>
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          {state.ok ? <p className="text-sm text-emerald-800">Cardápio atualizado.</p> : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={pending} className="bg-orange-900 text-orange-50 hover:bg-orange-800">
              {pending ? "Salvando..." : editing ? "Salvar alterações" : "Adicionar item"}
            </Button>
            {editing ? (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      <section className="space-y-3">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
            O cardápio está vazio. Cadastre as marmitas, bebidas e sobremesas que você vende.
          </p>
        ) : (
          items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-orange-900/10 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-stone-900">{item.name}</p>
                  <p className="text-sm text-stone-600">
                    {item.category} · {formatBRL(item.price_cents)}
                    {item.active ? "" : " · fora do cardápio"}
                  </p>
                  {item.description ? <p className="mt-1 text-sm text-stone-700">{item.description}</p> : null}
                </div>
                <div className="flex flex-col gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditing(item)}>
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={toggling}
                    onClick={() =>
                      start(async () => {
                        await setMenuItemActive(item.id, !item.active);
                        router.refresh();
                      })
                    }
                  >
                    {item.active ? "Pausar" : "Reativar"}
                  </Button>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
