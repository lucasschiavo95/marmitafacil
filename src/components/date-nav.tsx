import Link from "next/link";
import { formatLongDate, formatShortDate, shiftDay } from "@/lib/format";

export function DateNav({
  date,
  path,
  extra,
}: {
  date: string;
  path: string;
  extra?: Record<string, string | undefined>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value) params.set(key, value);
  }
  const href = (day: string) => {
    const next = new URLSearchParams(params);
    next.set("data", day);
    const query = next.toString();
    return query ? `${path}?${query}` : path;
  };

  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-stone-600">{formatLongDate(date)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={href(shiftDay(date, -1))} className="inline-flex min-h-10 items-center rounded-full bg-white px-3 py-2 text-sm text-stone-700 ring-1 ring-orange-900/10">
          Dia anterior
        </Link>
        <form action={path} className="flex items-center gap-2">
          {Object.entries(extra ?? {}).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )}
          <input
            type="date"
            name="data"
            defaultValue={date}
            className="h-10 rounded-lg border border-orange-900/15 bg-white px-2 text-sm"
          />
          <button type="submit" className="inline-flex min-h-10 items-center rounded-full bg-orange-900 px-3 py-2 text-sm text-orange-50">
            Ver
          </button>
          <span className="text-xs text-stone-500">{formatShortDate(date)}</span>
        </form>
        <Link href={href(shiftDay(date, 1))} className="inline-flex min-h-10 items-center rounded-full bg-white px-3 py-2 text-sm text-stone-700 ring-1 ring-orange-900/10">
          Próximo dia
        </Link>
      </div>
    </div>
  );
}
