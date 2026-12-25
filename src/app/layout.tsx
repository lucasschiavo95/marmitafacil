import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { AppFrame } from "@/components/app-frame";
import { PageFallback } from "@/components/page-fallback";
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
        <Suspense
          fallback={
            <div className="flex min-h-full items-center justify-center bg-[#f6f1ea] px-4">
              <PageFallback label="Abrindo a MarmitaFácil..." />
            </div>
          }
        >
          <AppFrame>{children}</AppFrame>
        </Suspense>
      </body>
    </html>
  );
}
