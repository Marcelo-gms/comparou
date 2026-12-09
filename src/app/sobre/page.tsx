import type { Metadata } from "next";
import Link from "next/link";
import { InstitutionalPage } from "@/components/InstitutionalPage";
import { COMPANY } from "@/lib/company";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sobre nós",
  description: `Conheça o ${publicEnv.siteName}: comparamos preços entre lojas parceiras, mostramos o histórico de preço e avisamos as melhores ofertas no Telegram.`,
  alternates: { canonical: "/sobre" },
};

export default function SobrePage() {
  return (
    <InstitutionalPage title={`Sobre o ${publicEnv.siteName}`}>
      <p>
        O <strong>{publicEnv.siteName}</strong> é um comparador de preços e vitrine de ofertas. Nosso objetivo é simples:
        ajudar você a pagar menos e a saber se uma promoção é real antes de comprar.
      </p>

      <h2>Como funciona</h2>
      <ul>
        <li>
          Reunimos ofertas de <strong>lojas parceiras</strong> por meio da Lomadee, uma rede de afiliados. Os preços são
          atualizados automaticamente ao longo do dia.
        </li>
        <li>
          Guardamos o <strong>histórico de preço</strong> de cada produto. Assim você vê se o valor atual está mesmo abaixo
          do normal ou se o desconto é só aparente.
        </li>
        <li>
          Quando você escolhe uma oferta, levamos você direto para a página da loja. A compra, o pagamento, a entrega e a
          troca acontecem na loja.
        </li>
        <li>
          As melhores quedas de preço também vão para o nosso{" "}
          <a href={publicEnv.telegramLink} target="_blank" rel="noopener noreferrer">
            canal no Telegram
          </a>
          , muitas vezes antes de esgotarem.
        </li>
      </ul>

      <h2>Transparência</h2>
      <p>
        O {publicEnv.siteName} é gratuito para você. Quando uma compra é feita a partir dos nossos links, a loja pode nos
        pagar uma comissão. <strong>Isso não muda o preço que você paga</strong> e não interfere na ordem das ofertas, que
        seguem critérios como desconto e preço.
      </p>
      <p>
        Preços e disponibilidade mudam a todo momento. Sempre confira o valor final na loja antes de concluir a compra.
      </p>

      <h2>Quem somos</h2>
      <p>
        O {publicEnv.siteName} é mantido pela <strong>{COMPANY.name}</strong>, inscrita no CNPJ{" "}
        <strong>{COMPANY.cnpj}</strong>.
      </p>
      <p>
        Dúvidas, sugestões ou parcerias: veja a página de <Link href="/contato">contato</Link>.
      </p>
    </InstitutionalPage>
  );
}
