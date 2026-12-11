import { unauthorized } from "@/lib/cron-auth";
import { getMediaOffers } from "@/lib/media";
import { isAuthorizedMedia } from "@/lib/media-auth";
import { SORTS, type SortKey } from "@/lib/queries";

function intParam(value: string | null, def: number, min: number, max: number) {
  const n = value === null || value === "" ? def : Number(value);
  if (!Number.isInteger(n)) return def;
  return Math.min(Math.max(n, min), max);
}

/**
 * Ofertas com preços atuais, só leitura, para a automação de redes sociais.
 * curl -H "Authorization: Bearer $MEDIA_API_SECRET" "https://SEU-SITE/api/media/offers?limit=10&sort=desconto"
 *
 * Parâmetros (todos opcionais):
 *   id           só este produto, ignorando os outros filtros (lista vazia se estiver indisponível)
 *   limit        1–100 (padrão 20)
 *   sort         desconto | menor-preco | maior-preco | recentes (padrão desconto)
 *   category     rótulo exato da categoria (ex.: "Moda Feminina")
 *   store        id da loja
 *   minDiscount  desconto mínimo em % (padrão 0)
 */
export async function GET(request: Request) {
  if (!isAuthorizedMedia(request)) return unauthorized();

  const url = new URL(request.url);
  const sortParam = url.searchParams.get("sort") ?? "desconto";
  if (!(sortParam in SORTS)) {
    return Response.json(
      { error: "sort inválido", opcoes: Object.keys(SORTS) },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const idParam = url.searchParams.get("id");
  const id = idParam === null ? undefined : Number(idParam);
  // Um id inválido não pode virar "sem filtro": quem chama receberia outros produtos.
  if (id !== undefined && (!Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    return Response.json({ error: "id inválido" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const items = await getMediaOffers({
      id,
      limit: intParam(url.searchParams.get("limit"), 20, 1, 100),
      sort: sortParam as SortKey,
      category: url.searchParams.get("category") || undefined,
      store: url.searchParams.get("store") || undefined,
      minDiscount: intParam(url.searchParams.get("minDiscount"), 0, 0, 100),
    });
    return Response.json(
      { generatedAt: new Date().toISOString(), count: items.length, items },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: (err as Error).message },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
