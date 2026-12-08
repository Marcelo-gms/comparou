# Projeto: Ecossistema de Ofertas (Site Comparador + Canal Telegram)

## Objetivo do Negócio

Construir um sistema unificado em um único repositório que:

1. Busca ofertas e cupons na API da Lomadee e gera links de afiliado.
2. Alimenta um **Site Comparador de Preços / Vitrine de Ofertas** (foco em SEO e tráfego orgânico).
3. Dispara automaticamente as melhores ofertas para um **Canal do Telegram**.
4. Converte visitantes do site em inscritos no Telegram por meio de CTAs estratégicos (ex: alertas de queda de preço, botão flutuante e banners nos cards de produto).

## Stack Recomendada (Unificada)

- **Framework Full-Stack:** Next.js (App Router) com TypeScript e Tailwind CSS (permite rodar o frontend do comparador e as rotas de backend/cron jobs no mesmo projeto).
- **Runtime:** Node.js (o Next.js, as rotas de API e os scripts/worker em `scripts/` rodam em Node).
- **Banco de Dados:** MySQL com Prisma 7 (adapter `@prisma/adapter-mariadb`; client gerado em `src/generated/prisma`). Decisão do usuário: MySQL, não SQLite. Dev local via `docker compose up -d` (porta 3307).
- **Automação / Agendamento:** Node-cron ou API Routes protegidas para sincronizar produtos e disparar no Telegram.

## Variáveis de Ambiente (.env)

Nunca faça commit do `.env`. Crie um `.env.example` e solicite ao usuário preencher:

- `LOMADEE_API_KEY=` (Chave da API v3/atual da Lomadee)
- `LOMADEE_CHANNEL_ID=` (ID do canal cadastrado na Lomadee)
- `TELEGRAM_BOT_TOKEN=` (Token do bot administrador do canal)
- `TELEGRAM_CHAT_ID=` (Username `@seucanal` ou ID numérico `-100...`)
- `NEXT_PUBLIC_TELEGRAM_LINK=` (Link público de convite para o canal, ex: `https://t.me`)

## Regras da API da Lomadee

- Base URL: `https://api.lomadee.com.br` (docs: https://docs.lomadee.com.br/api-reference/introduction), autenticação via header `x-api-key`. Preços: a doc diz centavos, mas a API real devolve reais com decimais (ex.: 159.99); `normalizeProduct` converte para centavos. Produtos não trazem link de afiliado: use o deep link `https://lmdee.link/deep/{LOMADEE_CHANNEL_ID}?url=...` ou o encurtador `POST /affiliate/shortener/url`.
- **Rate Limit:** Respeite o limite de **10 requisições/minuto** para busca de produtos e **60 req/min** geral. Implemente filas/delays entre chamadas e cache local no banco de dados.
- **Deduplicação:** Salve o ID do produto/oferta e o último preço registrado no banco. Só envie ao Telegram se for uma oferta nova ou se houver queda real de preço (ex: > 10%).

## Requisitos do Site Comparador (Frontend)

- Página inicial com barra de busca, filtro por categorias/lojas e grid de ofertas em destaque.
- Página de produto/comparação otimizada para SEO (`generateMetadata` dinâmico) mostrando histórico/variação de preço quando disponível.
- **Funil Site -> Telegram:**
  - Banner no topo e no meio da listagem: _"Receba ofertas relâmpago antes de todo mundo no nosso Telegram"_.
  - Botão de _"Criar alerta de preço / Entrar no grupo VIP"_ nos cards de produto redirecionando para `NEXT_PUBLIC_TELEGRAM_LINK`.

## Requisitos do Bot do Telegram

- Formatação limpa em HTML ou MarkdownV2:
  - Título do produto em negrito
  - Preço antigo riscado + **Preço atual em destaque** + % de desconto
  - Nome da loja parceira e cupom (se houver)
  - Link curto de afiliado da Lomadee + link opcional para ver mais opções no site.
- Enviar com imagem do produto (`sendPhoto`) sempre que a URL da imagem for válida.

## Fluxo de Trabalho (Instruções para o Claude)

1. **Antes de codar:** Verifique se o diretório está vazio e inicialize o projeto Next.js + Tailwind + MySQL. (Concluído: veja o README para comandos.)
2. **Passo 1 (Integração Lomadee):** Crie o cliente da API da Lomadee (`src/lib/lomadee.ts`) com tratamento de erros e rate limit, e teste a busca de produtos.
3. **Passo 2 (Banco e Sync):** Configure o schema do banco para armazenar produtos, lojas e log de envios ao Telegram.
4. **Passo 3 (Bot Telegram):** Crie o serviço de disparo (`src/lib/telegram.ts`) e um endpoint/script de teste para validar o envio de 1 oferta real.
5. **Passo 4 (Frontend Comparador):** Construa a vitrine responsiva com os CTAs de captura para o Telegram.

## Notas técnicas

- Next.js 16 com `cacheComponents`: leituras do banco nas páginas ficam dentro de `<Suspense>` e as funções de `src/lib/queries.ts` chamam `await io()` antes do I/O. Leia `node_modules/next/dist/docs/` antes de usar APIs do Next (ver AGENTS.md).
- Scripts Node em `scripts/` rodam com `tsx` e importam `dotenv/config`.
- Produção: Integrator, plano Node Start (256 MB RAM). Build local com `npm run build:deploy` (Next `output: "standalone"`); o servidor roda só `server.js` com `ENABLE_SCHEDULER=1` (agendamento via `src/instrumentation.ts`). Não rodar site + worker juntos no plano (não cabe na RAM). Ver DEPLOY.md.
- MySQL da Integrator usa MyISAM como padrão (índice máx. 1000 bytes). Colunas indexadas: no máximo 191 caracteres somados por índice (utf8mb4 = 4 bytes/char). Instalação no servidor usa `deploy/schema.sql` (gerado com ENGINE=InnoDB); atualizações, só as pastas novas de `prisma/migrations`. Criar migrations com `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` quando o `migrate dev` pedir confirmação interativa.
