import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-heading text-3xl text-orange-950">Pedido não encontrado</h1>
      <p className="mt-2 text-sm text-stone-600">Esse pedido não está mais na lista de hoje.</p>
      <Link href="/pedidos" className="mt-4 inline-block text-sm font-medium text-orange-900 underline">
        Ver pedidos
      </Link>
    </div>
  );
}
