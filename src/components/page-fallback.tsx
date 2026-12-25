export function PageFallback({ label = "Carregando o dia..." }: { label?: string }) {
  return (
    <div className="rounded-2xl border border-orange-900/10 bg-white/70 p-6 text-sm text-stone-600">
      {label}
    </div>
  );
}
