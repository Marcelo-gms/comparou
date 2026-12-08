/**
 * Cliente da API de afiliados da Lomadee.
 * Docs: https://docs.lomadee.com.br/api-reference/introduction
 *
 * - Autenticação: header `x-api-key`.
 * - Limites: 60 req/min geral e 10 req/min em GET /affiliate/products
 *   (balde próprio, não conta no geral). Respeitados aqui com uma janela
 *   deslizante por processo; em 429/503 aguardamos o `Retry-After`.
 * - Preços: a doc diz centavos, mas a API real devolve REAIS com decimais
 *   (ex.: 159.99). A normalização converte para centavos.
 */
import "./network";
import { lomadeeEnv } from "./env";
import { discountPct, stripHtml } from "./format";

const DEFAULT_BASE_URL = "https://api.lomadee.com.br";
const DEEP_LINK_BASE_URL = "https://lmdee.link/deep";
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;

// ---------------------------------------------------------------------------
// Rate limit
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Janela deslizante: no máximo `limit` chamadas em `windowMs`. */
class SlidingWindowLimiter {
  private timestamps: number[] = [];
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Aguarda até haver vaga. As chamadas são atendidas em ordem. */
  acquire(): Promise<void> {
    const next = this.queue.then(() => this.waitForSlot());
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Bloqueia o balde até `untilMs` (usado quando a API devolve 429). */
  pauseUntil(untilMs: number) {
    // Preenche a janela para que a próxima vaga só abra em `untilMs`.
    const fakeStart = untilMs - this.windowMs;
    this.timestamps = Array.from({ length: this.limit }, () => fakeStart);
  }

  private async waitForSlot() {
    for (;;) {
      const now = Date.now();
      this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);
      if (this.timestamps.length < this.limit) {
        this.timestamps.push(now);
        return;
      }
      const waitMs = this.windowMs - (now - this.timestamps[0]) + 50;
      await sleep(waitMs);
    }
  }
}

// Um pouco abaixo dos limites oficiais, como margem de segurança.
const limiters = {
  products: new SlidingWindowLimiter(9, 60_000),
  general: new SlidingWindowLimiter(55, 60_000),
};
type Bucket = keyof typeof limiters;

// ---------------------------------------------------------------------------
// Erros e requisição base
// ---------------------------------------------------------------------------

export class LomadeeError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "LomadeeError";
  }
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: "GET" | "POST";
  query?: Record<string, QueryValue>;
  body?: unknown;
  bucket?: Bucket;
}

function retryAfterMs(res: Response): number {
  const header = res.headers.get("retry-after");
  const seconds = header ? Number(header) : NaN;
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000 + 250;
  const reset = Number(res.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(reset) && reset > 0) return Math.max(reset * 1000 - Date.now(), 1000);
  return 10_000;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const env = lomadeeEnv();
  const baseUrl = (env.LOMADEE_API_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const url = new URL(baseUrl + path);
  for (const [key, value] of Object.entries(opts.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }

  const bucket = opts.bucket ?? "general";
  const limiter = limiters[bucket];

  for (let attempt = 0; ; attempt++) {
    await limiter.acquire();

    let res: Response;
    try {
      res = await fetch(url, {
        method: opts.method ?? "GET",
        headers: {
          "x-api-key": env.LOMADEE_API_KEY,
          accept: "application/json",
          ...(opts.body !== undefined ? { "content-type": "application/json" } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        await sleep(2 ** attempt * 1000);
        continue;
      }
      throw new LomadeeError(`Falha de rede ao chamar ${path}: ${(err as Error).message}`, 0);
    }

    // 429: rate limit. 502/503/504: instabilidade da API (o 504 vem do Cloudflare).
    if ((res.status === 429 || (res.status >= 502 && res.status <= 504)) && attempt < MAX_RETRIES) {
      const wait = retryAfterMs(res);
      limiter.pauseUntil(Date.now() + wait);
      console.warn(`[lomadee] ${res.status} em ${path}; aguardando ${Math.round(wait / 1000)}s`);
      continue;
    }

    const text = await res.text();
    let data: unknown = undefined;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      data = text;
    }

    if (!res.ok) {
      // A API usa dois formatos: {success,message,code} e {message,error,statusCode}.
      const obj = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
      const message = Array.isArray(obj.message) ? obj.message.join("; ") : String(obj.message ?? text ?? res.statusText);
      const code = (obj.code ?? obj.error) as string | undefined;
      throw new LomadeeError(`Lomadee ${res.status} em ${path}: ${message}`, res.status, code, data);
    }

    return data as T;
  }
}

// ---------------------------------------------------------------------------
// Tipos da API (somente os campos usados; a API devolve mais)
// ---------------------------------------------------------------------------

export interface LomadeePricing {
  listPrice?: number | null;
  price?: number | null;
}

export interface LomadeeProductOption {
  id?: string;
  ean?: string;
  name?: string;
  available?: boolean;
  images?: { url?: string }[];
  categories?: unknown[];
  pricing?: LomadeePricing[];
}

export interface LomadeeProduct {
  id: string;
  _id?: string;
  organizationId: string;
  available?: boolean;
  name: string;
  description?: string;
  url: string;
  images?: { url?: string }[];
  options?: LomadeeProductOption[];
  pricing?: LomadeePricing[];
  /** Categorias da loja/marca (ex.: { id: 244, name: "tv_audio" }), não do produto. */
  categories?: unknown[];
  updatedAt?: string;
}

export interface ProductsQuery {
  page?: number;
  /** 1 a 100 (padrão da API: 5). */
  limit?: number;
  search?: string;
  /** Faixa em centavos: "de:até", ex. "7400:8000". */
  price?: string;
  organizationIds?: string[];
  isAvailable?: boolean;
  pagination?: "offset" | "cursor";
  cursor?: string;
}

export interface ProductsResponse {
  data: LomadeeProduct[];
  meta?: { hasNextPage?: boolean; nextCursor?: string | null };
}

export interface LomadeeBrand {
  id: string;
  name: string;
  slug?: string;
  logo?: string;
  site?: string;
  segment?: string;
  commission?: { value?: number; transfer?: string };
}

export interface BrandsResponse {
  data: LomadeeBrand[];
  pagination?: { total: number; page: number; limit: number; totalPages: number };
}

export type CampaignType = "PersonalCoupon" | "GenericCoupon" | "Offer";

export interface LomadeeCampaign {
  id: string;
  name: string;
  type: CampaignType;
  offerType?: "Spreadsheet" | "Url";
  description?: string | null;
  code?: string | null;
  url?: string | null;
  organizationId: string;
  isHighlight?: boolean;
  status: "onTime" | "expired" | "scheduled";
  period?: { startAt?: string | null; endAt?: string | null } | null;
  categories?: string[];
}

export interface CampaignsResponse {
  data: LomadeeCampaign[] | LomadeeCampaign;
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface ShortenRequest {
  organizationId: string;
  type: "Coupon" | "Offer" | "BrandPage" | "Custom" | "Home";
  featureId?: string;
  url?: string;
  mdasc?: string;
}

export interface ShortenChannelResult {
  id: string;
  name: string;
  availableChannel?: { id: string; name: string };
  shortUrls: string[];
  message?: string | null;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

/** GET /affiliate/products: 10 req/min. */
export function listProducts(query: ProductsQuery = {}): Promise<ProductsResponse> {
  const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
  return request<ProductsResponse>("/affiliate/products", {
    bucket: "products",
    query: {
      page: query.cursor ? undefined : query.page,
      limit,
      search: query.search,
      price: query.price,
      organizationIds: query.organizationIds?.join(","),
      isAvailable: query.isAvailable,
      pagination: query.pagination,
      cursor: query.cursor,
    },
  });
}

/**
 * Percorre páginas de produtos. Com `search` usa paginação por offset
 * (o modo cursor não aceita busca); sem `search`, usa cursor.
 */
export async function* iterateProducts(
  query: Omit<ProductsQuery, "page" | "cursor" | "pagination">,
  maxPages: number,
): AsyncGenerator<LomadeeProduct[]> {
  const limit = Math.min(Math.max(query.limit ?? 100, 1), 100);

  if (query.search) {
    for (let page = 1; page <= maxPages; page++) {
      const { data } = await listProducts({ ...query, limit, page });
      if (!data?.length) return;
      yield data;
      if (data.length < limit) return;
    }
    return;
  }

  let cursor: string | undefined;
  for (let page = 1; page <= maxPages; page++) {
    const res = await listProducts({ ...query, limit, pagination: "cursor", cursor });
    if (!res.data?.length) return;
    yield res.data;
    if (!res.meta?.hasNextPage || !res.meta.nextCursor) return;
    cursor = res.meta.nextCursor;
  }
}

/** GET /affiliate/brands: lojas parceiras (máx. 20 por página). */
export function listBrands(query: { page?: number; search?: string } = {}): Promise<BrandsResponse> {
  return request<BrandsResponse>("/affiliate/brands", {
    query: { page: query.page ?? 1, limit: 20, search: query.search },
  });
}

/** GET /affiliate/campaigns: cupons e ofertas (máx. 20 por página). Escopo campaigns:read. */
export async function listCampaigns(
  query: { page?: number; types?: CampaignType[]; status?: string[]; organizationId?: string } = {},
): Promise<{ data: LomadeeCampaign[]; meta?: CampaignsResponse["meta"] }> {
  const res = await request<CampaignsResponse>("/affiliate/campaigns", {
    query: {
      page: query.page ?? 1,
      limit: 20,
      types: query.types?.join(","),
      status: (query.status ?? ["onTime"]).join(","),
      organizationId: query.organizationId,
    },
  });
  // A doc é ambígua quanto a `data` ser objeto ou lista: normalizamos.
  const data = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  return { data, meta: res.meta };
}

/** POST /affiliate/shortener/url: gera links curtos por canal. Escopo shortener:write. */
export function createShortLinks(body: ShortenRequest): Promise<ShortenChannelResult[]> {
  return request<ShortenChannelResult[]>("/affiliate/shortener/url", { method: "POST", body });
}

// ---------------------------------------------------------------------------
// Links de afiliado
// ---------------------------------------------------------------------------

/**
 * Deep link de afiliado (sem chamada à API): redireciona para `url`
 * com o rastreamento do canal. `mdasc` é o sub-ID do clique (ex.: "site", "telegram").
 */
export function buildDeepLink(url: string, mdasc?: string): string {
  const channel = process.env.LOMADEE_CHANNEL_ID;
  if (!channel) return url;
  const params = new URLSearchParams();
  if (mdasc) params.set("mdasc", mdasc);
  params.set("url", url);
  return `${DEEP_LINK_BASE_URL}/${encodeURIComponent(channel)}?${params.toString()}`;
}

/**
 * Link curto de afiliado para uma URL de produto. Usa o encurtador da Lomadee
 * e cai para o deep link se o canal não estiver liberado ou a chamada falhar.
 */
export async function getShortAffiliateLink(organizationId: string, url: string, mdasc?: string): Promise<string> {
  const channelId = process.env.LOMADEE_CHANNEL_ID;
  try {
    const results = await createShortLinks({ organizationId, type: "Custom", url, mdasc });
    const allowed = results.filter((r) => !r.message && r.shortUrls?.length);
    const mine =
      allowed.find((r) => r.id === channelId || r.name === channelId || r.availableChannel?.id === channelId) ??
      allowed[0];
    if (mine) return mine.shortUrls[0];
    const reason = results.find((r) => r.message)?.message;
    if (reason) console.warn(`[lomadee] encurtador sem link para ${organizationId}: ${reason}`);
  } catch (err) {
    console.warn(`[lomadee] encurtador falhou, usando deep link: ${(err as Error).message}`);
  }
  return buildDeepLink(url, mdasc);
}

// ---------------------------------------------------------------------------
// Normalização
// ---------------------------------------------------------------------------

export interface NormalizedProduct {
  externalId: string;
  storeId: string;
  name: string;
  description: string | null;
  category: string | null;
  imageUrl: string | null;
  productUrl: string;
  priceCents: number;
  listPriceCents: number | null;
  discountPct: number;
  available: boolean;
}

function firstValidUrl(images?: { url?: string }[]): string | null {
  const url = images?.find((i) => typeof i?.url === "string" && /^https?:\/\//.test(i.url))?.url;
  return url ? url.replace(/^http:\/\//, "https://") : null;
}

/** Categorias genéricas demais para servir de filtro. */
const IGNORED_CATEGORIES = new Set(["commerce_retail"]);

/** Rótulos em português para as categorias observadas na API. */
const CATEGORY_LABELS: Record<string, string> = {
  home_utilities: "Casa e Utilidades",
  home_decor: "Casa e Decoração",
  tv_audio: "TV e Áudio",
  parts_accessories: "Peças e Acessórios",
  sports_leisure: "Esporte e Lazer",
  sports_items: "Artigos Esportivos",
  games_hobby: "Games e Hobbies",
  entertainment_media: "Entretenimento",
  components_accessories: "Componentes e Acessórios",
  womens_clothing: "Moda Feminina",
  mens_clothing: "Moda Masculina",
  kids_clothing: "Moda Infantil",
  industry_production: "Indústria",
};

/** "foo_bar" -> "Foo bar" para categorias ainda sem rótulo (adicione-as acima). */
function humanizeCategory(key: string): string {
  const text = key.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function categoryName(...sources: (unknown[] | undefined)[]): string | null {
  for (const categories of sources) {
    const names = (categories ?? [])
      .map((c) => (typeof c === "string" ? c : (c as { name?: string })?.name))
      .filter((n): n is string => typeof n === "string" && n.trim() !== "")
      .map((n) => n.trim())
      .filter((n) => !IGNORED_CATEGORIES.has(n));
    if (names[0]) return (CATEGORY_LABELS[names[0]] ?? humanizeCategory(names[0])).slice(0, 191);
  }
  return null;
}

/**
 * Converte o produto da API para o formato do banco. Retorna null quando
 * falta o mínimo para exibir (preço ou URL).
 */
export function normalizeProduct(p: LomadeeProduct): NormalizedProduct | null {
  const options = p.options ?? [];
  const option = options.find((o) => o.available !== false && o.pricing?.some((x) => x.price)) ?? options[0];
  const pricing = option?.pricing?.find((x) => x.price) ?? p.pricing?.find((x) => x.price);

  // Reais -> centavos (ver nota no topo do arquivo).
  const price = Math.round((pricing?.price ?? 0) * 100);
  if (!p.id || !p.organizationId || !p.url || !price || price <= 0) return null;

  const rawList = Math.round((pricing?.listPrice ?? 0) * 100);
  const listPrice = rawList > price ? rawList : null;
  const description = p.description ? stripHtml(p.description).slice(0, 5000) : null;

  return {
    externalId: String(p.id).slice(0, 191),
    storeId: p.organizationId,
    name: p.name.trim().slice(0, 512),
    description: description || null,
    category: categoryName(option?.categories, p.categories),
    imageUrl: firstValidUrl(option?.images) ?? firstValidUrl(p.images),
    productUrl: p.url,
    priceCents: price,
    listPriceCents: listPrice,
    discountPct: discountPct(price, listPrice),
    available: p.available !== false && option?.available !== false,
  };
}
