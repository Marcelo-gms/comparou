import type { Metadata } from "next";
import Link from "next/link";
import { InstitutionalPage } from "@/components/InstitutionalPage";
import { COMPANY } from "@/lib/company";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Contato",
  description: `Fale com o ${publicEnv.siteName}: dúvidas, sugestões, parcerias e solicitações sobre seus dados.`,
  alternates: { canonical: "/contato" },
};

export default function ContatoPage() {
  return (
    <InstitutionalPage title="Contato">
      <p>Fale com a gente pelos canais abaixo. Respondemos o mais rápido possível, em dias úteis.</p>

      <h2>E-mail</h2>
      <p>
        <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
      </p>
      <p>Use o e-mail para dúvidas, sugestões, parcerias, avisos de oferta com problema e pedidos sobre seus dados.</p>

      <h2>Telegram</h2>
      <p>
        Acompanhe as ofertas no nosso{" "}
        <a href={publicEnv.telegramLink} target="_blank" rel="noopener noreferrer">
          canal no Telegram
        </a>
        .
      </p>

      <h2>Problemas com uma compra?</h2>
      <p>
        O {publicEnv.siteName} não vende produtos. Pedido, pagamento, entrega, troca e garantia são de responsabilidade da
        loja onde a compra foi feita. Para esses casos, procure o atendimento da própria loja: ela tem os dados do seu
        pedido e pode resolver mais rápido.
      </p>

      <h2>Seus dados (LGPD)</h2>
      <p>
        Para exercer seus direitos de titular de dados, escreva para{" "}
        <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. Saiba mais na nossa{" "}
        <Link href="/politica-de-privacidade">Política de Privacidade</Link>.
      </p>

      <p className="text-sm text-zinc-500">
        {COMPANY.name}: CNPJ {COMPANY.cnpj}
      </p>
    </InstitutionalPage>
  );
}
