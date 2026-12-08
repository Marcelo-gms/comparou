import { isAuthorizedCron, unauthorized } from "@/lib/cron-auth";
import { dispatchOffers } from "@/lib/dispatch";

/**
 * Envia as melhores ofertas pendentes ao canal. `?dry=1` só mostra o que seria enviado.
 * curl -X POST -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/telegram?dry=1"
 */
export async function POST(request: Request) {
  if (!isAuthorizedCron(request)) return unauthorized();
  const { searchParams } = new URL(request.url);
  try {
    const result = await dispatchOffers({
      dryRun: searchParams.get("dry") === "1",
      limit: searchParams.has("limit") ? Number(searchParams.get("limit")) : undefined,
    });
    return Response.json({ ok: true, ...result });
  } catch (err) {
    return Response.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}
