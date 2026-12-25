export function PageFallback({ label = "Carregando o dia..." }: { label?: string }) {
  return (
    <div className="min-h-[40vh] rounded-2xl border border-orange-900/10 bg-white/80 p-6 text-sm text-stone-700">
      {label}
    </div>
  );
}
