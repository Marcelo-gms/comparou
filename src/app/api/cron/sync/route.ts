import { isAuthorizedCron, unauthorized } from "@/lib/cron-auth";
import { syncAll } from "@/lib/sync";

/**
 * Sincroniza lojas, cupons e produtos da Lomadee.
 * curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/sync
 */
export async function POST(request: Request) {
  if (!isAuthorizedCron(request)) return unauthorized();
  try {
    const report = await syncAll();
    return Response.json({ ok: report.errors.length === 0, ...report });
  } catch (err) {
    return Response.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}
