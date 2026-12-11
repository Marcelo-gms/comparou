/**
 * Lojas ainda não vinculadas ao canal da Lomadee ficam com este nome genérico
 * (ver ensureStore em sync.ts). O link delas retorna "channel_not_approved",
 * então seus produtos ficam ocultos do site, do sitemap, do Telegram e da API de mídia
 * até a loja ter um nome real.
 */
export const PLACEHOLDER_STORE_NAME = "Loja parceira";

export const VISIBLE_PRODUCT = { store: { name: { not: PLACEHOLDER_STORE_NAME } } } as const;
