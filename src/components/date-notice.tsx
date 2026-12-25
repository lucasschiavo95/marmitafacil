export function DateNotice({ invalid }: { invalid: boolean }) {
  if (!invalid) return null;
  return (
    <p className="mb-4 rounded-2xl border border-orange-900/10 bg-white px-4 py-3 text-sm text-stone-700">
      Essa data não existe. Mostrando o dia de hoje.
    </p>
  );
}
