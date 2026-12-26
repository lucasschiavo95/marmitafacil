"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMenuItem, saveBusinessName, saveMenuItem, setMenuItemActive, type ActionState } from "@/lib/menu-actions";
import { formatBRL, groupByCategory, MENU_CATEGORIES } from "@/lib/format";
import type { MenuItem } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = {};

const emptyDraft = { name: "", category: "Marmita", price: "", description: "" };

export function MenuManager({ items, businessName }: { items: MenuItem[]; businessName: string }) {
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [state, action, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const submitted = {
      name: String(formData.get("name") ?? ""),
      category: String(formData.get("category") ?? "Marmita"),
      price: String(formData.get("price") ?? ""),
      description: String(formData.get("description") ?? ""),
    };
    const result = await saveMenuItem(prev, formData);
    if (result.ok) {
      setEditing(null);
      setDraft(emptyDraft);
    } else {
      setDraft(submitted);
    }
    return result;
  }, initial);
  const [nameState, nameAction, namePending] = useActionState(saveBusinessName, initial);
  const router = useRouter();
  const [busy, start] = useTransition();
  const [menuError, setMenuError] = useState<string | null>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);

  function startEdit(item: MenuItem) {
    setEditing(item);
    setDraft({
      name: item.name,
      category: item.category,
      price: (item.price_cents / 100).toFixed(2).replace(".", ","),
      description: item.description,
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-4">
        <form action={nameAction} className="space-y-3 rounded-2xl border border-orange-900/10 bg-white p-4">
          <h2 className="font-heading text-xl text-orange-950">Nome da marmitaria</h2>
          <Input key={businessName} name="business_name" defaultValue={businessName} className="h-10" />
          {nameState.error ? <p className="text-sm text-red-700">{nameState.error}</p> : null}
          {nameState.ok ? <p className="text-sm text-emerald-800">Nome salvo.</p> : null}
          <Button type="submit" disabled={namePending} className="h-10">
            {namePending ? "Salvando..." : "Salvar nome"}
          </Button>
        </form>

        <form
          action={action}
          noValidate
          className="space-y-3 rounded-2xl border border-orange-900/10 bg-white p-4"
          onReset={() => {
            const category = draft.category;
            queueMicrotask(() => {
              if (categoryRef.current) categoryRef.current.value = category;
            });
          }}
        >
          <h2 className="font-heading text-xl text-orange-950">{editing ? "Editar item" : "Novo item"}</h2>
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="category">Categoria</Label>
            <select
              ref={categoryRef}
              id="category"
              name="category"
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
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
              value={draft.price}
              onChange={(event) => setDraft({ ...draft, price: event.target.value })}
              placeholder="Exemplo: 22,00"
              className="h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Descrição</Label>
            <Textarea id="description" name="description" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </div>
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          {state.ok ? <p className="text-sm text-emerald-800">Cardápio atualizado.</p> : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={pending} className="h-10 bg-orange-900 text-orange-50 hover:bg-orange-800">
              {pending ? "Salvando..." : editing ? "Salvar alterações" : "Adicionar item"}
            </Button>
            {editing ? (
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => {
                  setEditing(null);
                  setDraft(emptyDraft);
                }}
              >
                Cancelar
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      <section className="space-y-3">
        {menuError ? <p className="text-sm text-red-700">{menuError}</p> : null}
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-orange-900/20 bg-white/70 p-5 text-sm text-stone-600">
            O cardápio está vazio. Cadastre as marmitas, bebidas e sobremesas que você vende.
          </p>
        ) : (
          groupByCategory(
            [...items].sort(
              (left, right) =>
                left.category.localeCompare(right.category, "pt-BR") ||
                Number(right.active) - Number(left.active) ||
                left.name.localeCompare(right.name, "pt-BR"),
            ),
          ).map(([category, group]) => (
            <section key={category} className="space-y-3">
              <h2 className="font-heading text-xl text-orange-950">{category}</h2>
              {group.map((item) => (
                <article key={item.id} className="rounded-2xl border border-orange-900/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-stone-900">{item.name}</p>
                      <p className="text-sm text-stone-600">
                        {formatBRL(item.price_cents)}
                        {item.active ? "" : " · fora do cardápio"}
                      </p>
                      {item.description ? <p className="mt-1 text-sm text-stone-700">{item.description}</p> : null}
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button type="button" variant="outline" className="h-10" onClick={() => startEdit(item)}>
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-10"
                        disabled={busy}
                        onClick={() =>
                          start(async () => {
                            setMenuError(null);
                            const result = await setMenuItemActive(item.id, !item.active);
                            if (result.error) setMenuError(result.error);
                            else router.refresh();
                          })
                        }
                      >
                        {item.active ? "Pausar" : "Reativar"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className="h-10"
                        disabled={busy}
                        onClick={() => {
                          if (!window.confirm(`Apagar ${item.name} do cardápio? Os pedidos já lançados continuam com esse item.`)) return;
                          start(async () => {
                            setMenuError(null);
                            const result = await deleteMenuItem(item.id);
                            if (result.error) setMenuError(result.error);
                            else {
                              if (editing?.id === item.id) {
                                setEditing(null);
                                setDraft(emptyDraft);
                              }
                              router.refresh();
                            }
                          });
                        }}
                      >
                        Apagar
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          ))
        )}
      </section>
    </div>
  );
}
