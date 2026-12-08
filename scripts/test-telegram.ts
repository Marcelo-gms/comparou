/**
 * Valida o bot enviando 1 oferta real ao canal.
 * Usa a melhor oferta do banco; se o banco estiver vazio, busca 1 produto na Lomadee.
 *
 * Uso:
 *   npm run telegram:test            # envia
 *   npm run telegram:test -- --dry   # só mostra a mensagem
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { publicEnv } from "../src/lib/env";
import { buildDeepLink, listProducts, normalizeProduct } from "../src/lib/lomadee";
import { formatOfferMessage, getMe, sendOffer, type OfferMessageInput } from "../src/lib/telegram";
import { buildOfferMessage, NOT_DEMO } from "../src/lib/dispatch";

async function offerFromDb(): Promise<{ productId: number; priceCents: number; message: OfferMessageInput } | null> {
  const product = await prisma.product.findFirst({
    where: { available: true, ...NOT_DEMO },
    include: { store: true },
    orderBy: [{ discountPct: "desc" }, { updatedAt: "desc" }],
  });
  if (!product) return null;
  return {
    productId: product.id,
    priceCents: product.priceCents,
    message: await buildOfferMessage({ product, reason: "new" }),
  };
}

async function offerFromApi(): Promise<OfferMessageInput> {
  const { data } = await listProducts({ search: "smartphone", limit: 10, isAvailable: true });
  const p = data.map(normalizeProduct).find((x) => x !== null);
  if (!p) throw new Error("Nenhum produto válido retornado pela Lomadee.");
  return {
    name: p.name,
    priceCents: p.priceCents,
    listPriceCents: p.listPriceCents,
    discountPct: p.discountPct,
    storeName: "Loja parceira",
    affiliateUrl: buildDeepLink(p.productUrl, "telegram"),
    siteUrl: publicEnv.siteUrl,
    imageUrl: p.imageUrl,
    headline: "TESTE DE OFERTA",
  };
}

async function main() {
  const dry = process.argv.includes("--dry");
  const fromDb = await offerFromDb();
  const message = fromDb?.message ?? (await offerFromApi());

  console.log("Mensagem:\n");
  console.log(formatOfferMessage(message));
  console.log(`\nImagem: ${message.imageUrl ?? "—"}`);
  if (dry) return;

  const me = await getMe();
  console.log(`\nBot: @${me.username}. Enviando...`);
  const sent = await sendOffer(message);
  console.log(`Enviado! message_id=${sent.message_id}`);

  if (fromDb) {
    await prisma.telegramPost.create({
      data: { productId: fromDb.productId, priceCents: fromDb.priceCents, status: "SENT", messageId: sent.message_id },
    });
  }
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
