import { timingSafeEqual } from "node:crypto";

/**
 * Valida `Authorization: Bearer <MEDIA_API_SECRET>` na rota /api/media/*.
 * Segredo próprio (não reutiliza o CRON_SECRET), para poder trocá-lo sem afetar o agendador.
 */
export function isAuthorizedMedia(request: Request): boolean {
  const secret = process.env.MEDIA_API_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
