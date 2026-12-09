/**
 * Envio de ofertas para o canal do Telegram (Bot API, parse_mode HTML).
 * Docs: https://core.telegram.org/bots/api
 */
import "./network";
import { telegramEnv } from "./env";
import { formatBRL, truncate } from "./format";

const API_BASE = "https://api.telegram.org";
const CAPTION_LIMIT = 1024; // legenda de foto
const MESSAGE_LIMIT = 4096; // mensagem de texto

export class TelegramError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly description?: string,
  ) {
    super(message);
    this.name = "TelegramError";
  }
}

interface TelegramResponse<T> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
  parameters?: { retry_after?: number };
}

interface TelegramMessage {
  message_id: number;
}

type InlineKeyboard = { text: string; url: string }[][];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function call<T>(method: string, payload: Record<string, unknown>, retries = 2): Promise<T> {
  const { TELEGRAM_BOT_TOKEN } = telegramEnv();
  const res = await fetch(`${API_BASE}/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({ ok: false }))) as TelegramResponse<T>;

  if (!data.ok) {
    const retryAfter = data.parameters?.retry_after;
    if (res.status === 429 && retryAfter && retries > 0) {
      await sleep((retryAfter + 1) * 1000);
      return call<T>(method, payload, retries - 1);
    }
    throw new TelegramError(
      `Telegram ${method} falhou (${res.status}): ${data.description ?? "erro desconhecido"}`,
      res.status,
      data.description,
    );
  }
  return data.result as T;
}

/** Escapa texto para parse_mode HTML. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function isValidImageUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * O Telegram recusa botões com URL local (localhost, IPs privados). Enquanto
 * NEXT_PUBLIC_SITE_URL não for o domínio público, o link do site é omitido.
 */
export function isPublicUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:" && protocol !== "http:") return false;
    return !(
      hostname === "localhost" ||
      hostname.endsWith(".local") ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0$)/.test(hostname)
    );
  } catch {
    return false;
  }
}

export interface OfferMessageInput {
  name: string;
  priceCents: number;
  listPriceCents?: number | null;
  discountPct?: number;
  storeName: string;
  couponCode?: string | null;
  affiliateUrl: string;
  siteUrl?: string | null;
  imageUrl?: string | null;
  /** Ex.: "Queda de preço" quando é um reenvio por queda. */
  headline?: string;
}

/** Monta a mensagem HTML da oferta, respeitando o limite de tamanho. */
export function formatOfferMessage(o: OfferMessageInput, limit = CAPTION_LIMIT): string {
  const build = (title: string) => {
    const lines: string[] = [];
    lines.push(`🔥 <b>${escapeHtml(o.headline ?? "OFERTA")}</b>`);
    lines.push("");
    lines.push(`<b>${escapeHtml(title)}</b>`);
    lines.push("");
    if (o.listPriceCents && o.listPriceCents > o.priceCents) {
      lines.push(`De: <s>${formatBRL(o.listPriceCents)}</s>`);
    }
    const discount = o.discountPct ? `  <b>(-${o.discountPct}%)</b>` : "";
    lines.push(`💰 Por: <b>${formatBRL(o.priceCents)}</b>${discount}`);
    lines.push(`🏪 Loja: ${escapeHtml(o.storeName)}`);
    if (o.couponCode) lines.push(`🎟️ Cupom: <code>${escapeHtml(o.couponCode)}</code>`);
    lines.push("");
    lines.push(`🛒 <a href="${escapeHtml(o.affiliateUrl)}">Comprar agora</a>`);
    if (isPublicUrl(o.siteUrl)) lines.push(`🔎 <a href="${escapeHtml(o.siteUrl)}">Ver mais opções no site</a>`);
    return lines.join("\n");
  };

  let message = build(o.name);
  // Encurta o título se a mensagem estourar o limite (as URLs não podem ser cortadas).
  if (message.length > limit) {
    const overflow = message.length - limit;
    message = build(truncate(o.name, Math.max(o.name.length - overflow - 1, 20)));
  }
  return message;
}

function offerKeyboard(o: OfferMessageInput): InlineKeyboard {
  const row = [{ text: "🛒 Comprar agora", url: o.affiliateUrl }];
  if (isPublicUrl(o.siteUrl)) row.push({ text: "🔎 Mais opções", url: o.siteUrl });
  return [row];
}

export async function sendMessage(text: string, keyboard?: InlineKeyboard, chatId?: string) {
  return call<TelegramMessage>("sendMessage", {
    chat_id: chatId ?? telegramEnv().TELEGRAM_CHAT_ID,
    text,
    parse_mode: "HTML",
    // Sem prévia: a prévia mostra a descrição da página da loja, que pode vir com HTML cru.
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

export async function sendPhoto(photoUrl: string, caption: string, keyboard?: InlineKeyboard, chatId?: string) {
  return call<TelegramMessage>("sendPhoto", {
    chat_id: chatId ?? telegramEnv().TELEGRAM_CHAT_ID,
    photo: photoUrl,
    caption,
    parse_mode: "HTML",
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

/**
 * Envia a oferta com foto quando a imagem é válida. Se o Telegram não
 * conseguir baixar a imagem, reenvia como texto.
 */
export async function sendOffer(o: OfferMessageInput, chatId?: string): Promise<TelegramMessage> {
  const keyboard = offerKeyboard(o);
  if (isValidImageUrl(o.imageUrl)) {
    try {
      return await sendPhoto(o.imageUrl, formatOfferMessage(o, CAPTION_LIMIT), keyboard, chatId);
    } catch (err) {
      // Qualquer 400 do sendPhoto é problema da imagem (ex.: "wrong HTTP URL specified").
      // Se o texto também falhar, o erro sobe e o disparo registra FAILED.
      if (!(err instanceof TelegramError) || err.status !== 400) throw err;
      console.warn(`[telegram] sendPhoto falhou (${err.description}); enviando como texto`);
    }
  }
  return sendMessage(formatOfferMessage(o, MESSAGE_LIMIT), keyboard, chatId);
}

/** Confirma que o token é válido (útil em testes). */
export function getMe() {
  return call<{ id: number; username: string; first_name: string }>("getMe", {});
}
