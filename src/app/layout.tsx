import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TelegramFloatingButton } from "@/components/TelegramFloatingButton";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: `${publicEnv.siteName}: compare preços e encontre ofertas`,
    template: `%s | ${publicEnv.siteName}`,
  },
  description:
    "Compare preços entre lojas, acompanhe o histórico e receba ofertas relâmpago com cupons de desconto no nosso Telegram.",
  openGraph: { type: "website", locale: "pt_BR", siteName: publicEnv.siteName },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <head>
        {/* Verificação do canal Site/Blog na Lomadee: fica fora do `metadata` para
            ir no <head> estático de todas as páginas, inclusive as com streaming. */}
        <meta name="lomadee" content="2324685" />
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <TelegramFloatingButton />
      </body>
    </html>
  );
}
