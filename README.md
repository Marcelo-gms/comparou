# Ecossistema de Ofertas

Site comparador de preços + canal do Telegram alimentados pela API de afiliados da Lomadee.

**Stack:** Node.js · Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MySQL · Prisma 7 · node-cron

## Primeiros passos

```bash
npm install                 # também gera o Prisma Client
cp .env.example .env        # preencha as credenciais
docker compose up -d        # MySQL local na porta 3307 (ou use o seu e ajuste DATABASE_URL)
npm run db:migrate          # cria as tabelas
npm run dev                 # http://localhost:3000
```

Para ver o layout antes de configurar a Lomadee: `npm run db:seed-demo`. Isso cria produtos fictícios; para apagá-los, rode `npm run db:seed-demo -- --clean`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run lomadee:test -- "air fryer"` | Busca produtos na Lomadee e mostra o resultado normalizado (`--raw` mostra o JSON bruto) |
| `npm run sync` | Sincroniza lojas, cupons e produtos (termos de `LOMADEE_SYNC_SEARCH_TERMS`) |
| `npm run sync -- "smart tv" notebook` | Sincroniza só os produtos desses termos |
| `npm run telegram:test -- --dry` | Mostra a mensagem que seria enviada |
| `npm run telegram:test` | Envia 1 oferta real ao canal (valida o bot) |
| `npm run dispatch -- --dry` | Lista as ofertas pendentes para o canal |
| `npm run dispatch` | Envia as ofertas pendentes |
| `npm run worker` | Agendador em processo separado: sync a cada 3h e Telegram a cada 30min, das 8h às 22h (`--now` roda já). Alternativa: `ENABLE_SCHEDULER=1` faz o próprio site agendar |
| `npm run db:studio` | Abre o Prisma Studio (ver e editar dados do banco) |
| `npm run build:deploy` | Gera `deploy/` e `deploy.zip` para produção (veja o [DEPLOY.md](DEPLOY.md)) |

As mesmas tarefas também estão disponíveis por HTTP, protegidas pelo `CRON_SECRET`:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/sync
curl -X POST -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/telegram?dry=1"
```

### API de mídia (somente leitura)

`GET /api/media/offers` entrega as ofertas ao projeto `midias_comparou`, que gera os vídeos das redes sociais. Exige `MEDIA_API_SECRET`, que é diferente do `CRON_SECRET`:

```bash
curl -H "Authorization: Bearer $MEDIA_API_SECRET" "http://localhost:3000/api/media/offers?minDiscount=15&limit=100"
curl -H "Authorization: Bearer $MEDIA_API_SECRET" "http://localhost:3000/api/media/offers?id=123"
```

Cada item traz preços, loja, descrição, cupom vigente, histórico de preço (até 120 pontos) e `lastSyncedAt`. Produtos indisponíveis e de demonstração não aparecem. Os outros filtros estão em `src/app/api/media/offers/route.ts`.

## Como funciona

- **`src/lib/lomadee.ts`**: cliente da API (`https://api.lomadee.com.br`, header `x-api-key`).
  - Respeita os limites de 10 req/min em produtos e 60 req/min geral, com uma janela deslizante por processo.
  - Em respostas 429 e 503, aguarda o `Retry-After` e tenta de novo.
  - Gera o link de afiliado por deep link (`lmdee.link/deep/{canal}`), com sub-ID `mdasc=site` ou `mdasc=telegram`, ou pelo encurtador da Lomadee.
- **`src/lib/sync.ts`**: grava lojas, produtos e cupons no MySQL. Registra um ponto de histórico a cada mudança de preço.
- **`src/lib/dispatch.ts`**: deduplicação dos envios ao Telegram.
  - Um produto novo vai ao canal se o desconto for maior ou igual a `TELEGRAM_MIN_DISCOUNT`.
  - Um produto já enviado só volta se o preço cair pelo menos `TELEGRAM_PRICE_DROP_PCT` em relação ao último envio.
  - Todo envio, com sucesso ou falha, fica registrado em `TelegramPost`.
- **`src/lib/telegram.ts`**: monta a mensagem em HTML.
  - Inclui título em negrito, preço antigo riscado, preço atual, % de desconto, loja, cupom, link curto e link para o site.
  - Envia com `sendPhoto` e cai para texto se a imagem falhar.
- **Site**:
  - Home com busca, filtros por loja e categoria, ordenação e paginação.
  - Página `/produto/[slug]` com `generateMetadata`, JSON-LD, histórico de preço, comparação entre lojas e cupons.
  - `sitemap.xml` e `robots.txt`.
- **Funil Site → Telegram**:
  - Banner no topo e no meio da listagem.
  - Botão "Criar alerta de preço / Entrar no grupo VIP" em cada card e na página de produto.
  - Botão flutuante.

## Escopos da chave Lomadee

A chave precisa de acesso a produtos, marcas, `campaigns:read` (cupons) e `shortener:write` (links curtos). Sem `shortener:write`, os envios usam o deep link, que também é rastreado.
