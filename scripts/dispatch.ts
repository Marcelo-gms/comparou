/**
 * Disparo manual de ofertas ao Telegram. Uso:
 *   npm run dispatch            # envia as ofertas pendentes
 *   npm run dispatch -- --dry   # mostra o que seria enviado
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { dispatchOffers } from "../src/lib/dispatch";

async function main() {
  const result = await dispatchOffers({ dryRun: process.argv.includes("--dry") });
  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
