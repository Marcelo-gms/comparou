/**
 * Sincronização manual. Uso:
 *   npm run sync                    # lojas + cupons + produtos (termos do .env)
 *   npm run sync -- "air fryer" tv  # só produtos destes termos
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { syncAll, syncProducts } from "../src/lib/sync";

async function main() {
  const terms = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const started = Date.now();
  const result = terms.length ? await syncProducts({ terms }) : await syncAll();
  console.log(JSON.stringify(result, null, 2));
  console.log(`Concluído em ${Math.round((Date.now() - started) / 1000)}s`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
