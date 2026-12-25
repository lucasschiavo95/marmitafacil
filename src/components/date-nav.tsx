"use client";

import Link from "next/link";
import { useState } from "react";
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
  const [picked, setPicked] = useState(date);
  const [seenDate, setSeenDate] = useState(date);
  if (date !== seenDate) {
    setSeenDate(date);
    setPicked(date);
  }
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
    <div className="mb-4 space-y-2">
      <p className="text-sm text-stone-600">{formatLongDate(date)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={href(shiftDay(date, -1))} className="inline-flex min-h-10 items-center rounded-full bg-white px-3 py-2 text-sm text-stone-700 ring-1 ring-orange-900/10">
          Dia anterior
        </Link>
        <form action={path} className="flex flex-wrap items-center gap-2">
          {Object.entries(extra ?? {}).map(([key, value]) =>
            value ? <input key={key} type="hidden" name={key} value={value} /> : null,
          )}
          <label className="relative inline-flex min-h-10 min-w-32 cursor-pointer items-center justify-center rounded-lg border border-orange-900/15 bg-white px-3 text-sm font-medium text-stone-800">
            <span>{formatShortDate(picked)}</span>
            <input
              type="date"
              name="data"
              value={picked}
              onChange={(event) => setPicked(event.target.value || date)}
              aria-label="Escolher outra data"
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          <button type="submit" className="inline-flex min-h-10 items-center rounded-full bg-orange-900 px-3 py-2 text-sm text-orange-50">
            Ver
          </button>
        </form>
        <Link href={href(shiftDay(date, 1))} className="inline-flex min-h-10 items-center rounded-full bg-white px-3 py-2 text-sm text-stone-700 ring-1 ring-orange-900/10">
          Próximo dia
        </Link>
      </div>
    </div>
  );
}
