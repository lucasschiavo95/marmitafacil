import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { AppFrame } from "@/components/app-frame";
import { PageFallback } from "@/components/page-fallback";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

const heading = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "MarmitaFácil",
  description: "Pedidos, produção e entregas da marmitaria em um só lugar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${heading.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<PageFallback label="Abrindo a MarmitaFácil..." />}>
          <AppFrame>{children}</AppFrame>
        </Suspense>
        <Toaster theme="light" />
      </body>
    </html>
  );
}
