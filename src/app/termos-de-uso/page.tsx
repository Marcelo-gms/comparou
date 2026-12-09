import type { Metadata } from "next";
import Link from "next/link";
import { InstitutionalPage } from "@/components/InstitutionalPage";
import { COMPANY, LEGAL_UPDATED_AT } from "@/lib/company";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: `Condições de uso do ${publicEnv.siteName}: como funcionam as ofertas, preços, cupons e links de afiliado.`,
  alternates: { canonical: "/termos-de-uso" },
};

export default function TermosPage() {
  return (
    <InstitutionalPage title="Termos de Uso" updatedAt={LEGAL_UPDATED_AT}>
      <p>
        Estes termos regem o uso do <strong>{publicEnv.siteName}</strong>, mantido pela{" "}
        <strong>{COMPANY.name}</strong>, CNPJ {COMPANY.cnpj}. Ao usar o site, você concorda com eles.
      </p>

      <h2>1. O que é o {publicEnv.siteName}</h2>
      <p>
        Um serviço gratuito de comparação e divulgação de ofertas de lojas parceiras. <strong>Não vendemos produtos</strong>
        : ao escolher uma oferta, você é levado ao site da loja, onde a compra acontece.
      </p>

      <h2>2. Preços, estoque e informações dos produtos</h2>
      <ul>
        <li>
          Preços, descontos, estoque, fotos e descrições vêm das lojas parceiras e são atualizados automaticamente ao longo
          do dia, mas podem mudar a qualquer momento.
        </li>
        <li>
          <strong>Vale sempre o preço e as condições exibidos na loja</strong> no momento da compra. Confira antes de
          finalizar.
        </li>
        <li>
          Apesar dos nossos cuidados, podem ocorrer erros ou atrasos de atualização. Se encontrar uma informação errada,
          avise pela página de <Link href="/contato">contato</Link>.
        </li>
        <li>
          O histórico de preço é informativo e se baseia nos valores que coletamos. Ele pode não registrar todas as
          variações ocorridas na loja.
        </li>
      </ul>

      <h2>3. Cupons de desconto</h2>
      <p>
        Os cupons são oferecidos pelas próprias lojas e seguem as regras delas, como validade, valor mínimo, produtos
        participantes e limite de uso. Um cupom pode expirar ou ser encerrado pela loja sem aviso prévio.
      </p>

      <h2>4. Links de afiliado</h2>
      <p>
        Participamos de programas de afiliados, como o da Lomadee. Quando uma compra é feita a partir dos nossos links, a
        loja pode nos pagar uma comissão. <strong>Isso não altera o preço que você paga.</strong>
      </p>

      <h2>5. Responsabilidades</h2>
      <p>
        Pedido, pagamento, entrega, troca, devolução e garantia são de responsabilidade da loja onde a compra foi feita,
        conforme as políticas dela e o Código de Defesa do Consumidor. O {publicEnv.siteName} não participa da venda e não
        tem acesso aos dados do seu pedido. Em caso de problema com uma compra, procure o atendimento da loja.
      </p>

      <h2>6. Canal no Telegram</h2>
      <p>
        O nosso canal no Telegram divulga ofertas com as mesmas condições destes termos e está sujeito também às regras do
        Telegram.
      </p>

      <h2>7. Propriedade intelectual</h2>
      <p>
        A marca, o logotipo e o layout do {publicEnv.siteName} pertencem à {COMPANY.name}. Nomes, marcas e imagens de
        produtos e lojas pertencem aos respectivos titulares e são exibidos apenas para identificar as ofertas.
      </p>

      <h2>8. Uso adequado</h2>
      <p>
        Não é permitido usar o site para fins ilícitos, tentar acessar áreas restritas, prejudicar o funcionamento do
        serviço ou coletar conteúdo de forma automatizada e abusiva.
      </p>

      <h2>9. Privacidade</h2>
      <p>
        O tratamento de dados pessoais está descrito na nossa{" "}
        <Link href="/politica-de-privacidade">Política de Privacidade</Link>.
      </p>

      <h2>10. Alterações e legislação</h2>
      <p>
        Podemos atualizar estes termos. A data da última atualização fica no topo da página. Estes termos seguem as leis
        brasileiras. Fica eleito o foro do domicílio do consumidor, nos termos do Código de Defesa do Consumidor.
      </p>

      <h2>11. Contato</h2>
      <p>
        <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
      </p>
    </InstitutionalPage>
  );
}
