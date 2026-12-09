import type { Metadata } from "next";
import Link from "next/link";
import { InstitutionalPage } from "@/components/InstitutionalPage";
import { COMPANY, LEGAL_UPDATED_AT } from "@/lib/company";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: `Como o ${publicEnv.siteName} trata dados pessoais e cookies, conforme a LGPD.`,
  alternates: { canonical: "/politica-de-privacidade" },
};

export default function PrivacidadePage() {
  const email = <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>;

  return (
    <InstitutionalPage title="Política de Privacidade" updatedAt={LEGAL_UPDATED_AT}>
      <p>
        Esta política explica como o <strong>{publicEnv.siteName}</strong> ({publicEnv.siteUrl.replace(/^https?:\/\//, "")}
        ) trata dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD).
      </p>

      <h2>1. Quem é o controlador</h2>
      <p>
        O controlador dos dados é a <strong>{COMPANY.name}</strong>, CNPJ {COMPANY.cnpj}. Canal de atendimento ao titular
        de dados: {email}.
      </p>

      <h2>2. Quais dados tratamos</h2>
      <p>
        O site <strong>não exige cadastro e não possui formulários</strong>. Não pedimos nome, CPF, telefone ou e-mail
        para você navegar. Tratamos apenas:
      </p>
      <ul>
        <li>
          <strong>Dados de navegação:</strong> endereço IP, tipo de navegador e dispositivo, páginas visitadas, origem do
          acesso, data e hora. São coletados automaticamente pelos registros do servidor e por ferramentas de estatística
          (veja o item 4).
        </li>
        <li>
          <strong>Dados que você nos envia:</strong> se você escrever para o nosso e-mail, usamos o seu endereço e o
          conteúdo da mensagem para responder.
        </li>
      </ul>

      <h2>3. Para que usamos os dados</h2>
      <ul>
        <li>
          <strong>Manter o site funcionando e seguro</strong> (prevenir abusos e corrigir erros), com base no legítimo
          interesse.
        </li>
        <li>
          <strong>Entender como o site é usado</strong> (páginas mais visitadas, origem das visitas) para melhorar o
          conteúdo, com base no legítimo interesse e, quando exigido, no seu consentimento.
        </li>
        <li>
          <strong>Registrar cliques em ofertas</strong> para que as lojas parceiras reconheçam a indicação e paguem a
          comissão, com base no legítimo interesse.
        </li>
        <li>
          <strong>Responder seus contatos</strong> e atender pedidos de titulares de dados.
        </li>
        <li>
          <strong>Cumprir obrigações legais</strong> ou ordens de autoridades competentes.
        </li>
      </ul>

      <h2>4. Cookies e ferramentas de terceiros</h2>
      <p>Cookies são pequenos arquivos salvos no seu navegador. Usamos:</p>
      <ul>
        <li>
          <strong>Google Tag Manager e Google Analytics</strong> (Google): medem visitas e uso do site de forma
          estatística. O Google pode tratar esses dados fora do Brasil, conforme a{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            política de privacidade do Google
          </a>
          . Você pode bloquear a coleta com o{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
            complemento de desativação do Google Analytics
          </a>
          .
        </li>
        <li>
          <strong>Links de afiliado (Lomadee e lojas parceiras):</strong> ao clicar em uma oferta, você passa pelos
          servidores da Lomadee antes de chegar à loja. A Lomadee e a loja podem registrar o clique e usar cookies próprios
          para atribuir a compra. A partir daí, valem as políticas de privacidade da loja.
        </li>
      </ul>
      <p>
        Você pode apagar ou bloquear cookies nas configurações do seu navegador. Algumas funções de medição deixarão de
        funcionar, mas o site continua disponível.
      </p>

      <h2>5. Compras e pagamentos</h2>
      <p>
        O {publicEnv.siteName} não vende produtos e <strong>não recebe dados de compra ou pagamento</strong>. Pedidos,
        pagamentos e entregas são tratados diretamente pela loja escolhida, conforme a política de privacidade dela.
      </p>

      <h2>6. Telegram</h2>
      <p>
        Ao entrar no nosso canal do Telegram, o tratamento dos seus dados segue a política do Telegram. Não coletamos dados
        dos inscritos além do que o próprio Telegram exibe aos administradores do canal.
      </p>

      <h2>7. Com quem compartilhamos</h2>
      <p>
        <strong>Não vendemos dados pessoais.</strong> Os dados podem ser tratados pelos seguintes fornecedores, apenas
        para as finalidades acima:
      </p>
      <ul>
        <li>a empresa de hospedagem do site;</li>
        <li>o Google, para estatísticas;</li>
        <li>a Lomadee e as lojas parceiras, nos cliques em ofertas;</li>
        <li>autoridades públicas, quando houver obrigação legal ou ordem judicial.</li>
      </ul>

      <h2>8. Por quanto tempo guardamos</h2>
      <p>
        Guardamos os dados pelo tempo necessário às finalidades desta política. Os registros de acesso são mantidos pelo
        prazo de 6 meses previsto no Marco Civil da Internet (Lei nº 12.965/2014). Os dados de estatística seguem o prazo
        de retenção configurado no Google Analytics. Mensagens de e-mail são guardadas enquanto forem úteis para o
        atendimento.
      </p>

      <h2>9. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode pedir, a qualquer momento:</p>
      <ul>
        <li>confirmação de que tratamos seus dados e acesso a eles;</li>
        <li>correção de dados incompletos, inexatos ou desatualizados;</li>
        <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;</li>
        <li>portabilidade dos dados;</li>
        <li>informação sobre com quem compartilhamos seus dados;</li>
        <li>revogação do consentimento, quando o tratamento depender dele.</li>
      </ul>
      <p>
        Para isso, escreva para {email}. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>10. Segurança</h2>
      <p>
        O site usa conexão criptografada (HTTPS) e adotamos medidas técnicas razoáveis para proteger os dados. Nenhum
        sistema é totalmente imune a incidentes. Se ocorrer algum incidente relevante, vamos comunicar os titulares e a
        ANPD, conforme a lei.
      </p>

      <h2>11. Crianças e adolescentes</h2>
      <p>O site não é direcionado a crianças e não coleta intencionalmente dados de menores de idade.</p>

      <h2>12. Alterações nesta política</h2>
      <p>
        Podemos atualizar esta política. A data da última atualização fica no topo da página. Veja também os nossos{" "}
        <Link href="/termos-de-uso">Termos de Uso</Link>.
      </p>
    </InstitutionalPage>
  );
}
