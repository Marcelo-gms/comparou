import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { GoogleTag } from "@/components/GoogleTag";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { COMPANY } from "@/lib/company";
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
        {/* Dados da organização (schema.org) para o Google. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: publicEnv.siteName,
              url: publicEnv.siteUrl,
              logo: `${publicEnv.siteUrl}/brand/logo-full.png`,
              slogan: "Compare preços. Economize de verdade!",
              legalName: COMPANY.name,
              taxID: COMPANY.cnpj,
              email: COMPANY.email,
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                email: COMPANY.email,
                availableLanguage: "pt-BR",
              },
              sameAs: [publicEnv.telegramLink],
            }),
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <TelegramFloatingButton />
        <Analytics />
        <GoogleTag />
      </body>
    </html>
  );
}
