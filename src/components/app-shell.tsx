"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, CookingPot, House, MapPinned, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Hoje", icon: House },
  { href: "/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/producao", label: "Produção", icon: CookingPot },
  { href: "/entregas", label: "Entregas", icon: MapPinned },
  { href: "/cardapio", label: "Cardápio", icon: UtensilsCrossed },
];

export function AppShell({
  businessName,
  children,
}: {
  businessName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[radial-gradient(circle_at_top,_#fff7ed,_#f6f1ea_42%,_#efe7dc)]">
      <header className="sticky top-0 z-30 border-b border-orange-900/10 bg-[#fffaf4]/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex min-h-10 min-w-0 flex-col justify-center">
            <p className="font-heading text-lg leading-none text-orange-950">MarmitaFácil</p>
            <p className="truncate text-xs text-stone-600">{businessName}</p>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm font-medium",
                    active ? "bg-orange-900 text-orange-50" : "text-stone-700 hover:bg-orange-100",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 md:pb-10">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-orange-900/10 bg-[#fffaf4]/95 backdrop-blur print:hidden md:hidden">
        <ul className="grid grid-cols-5">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "flex flex-col items-center gap-1 px-1 py-2 text-[11px] font-medium",
                    active ? "text-orange-900" : "text-stone-500",
                  )}
                >
                  <Icon className="size-5" />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
