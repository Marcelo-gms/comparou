/**
 * Dados FICTÍCIOS para visualizar o site antes de configurar a Lomadee.
 *   npm run db:seed-demo             # cria
 *   npm run db:seed-demo -- --clean  # remove
 * Tudo fica nas lojas com id "demo-*", sem relação com lojas reais.
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { discountPct, slugify } from "../src/lib/format";

const STORES = [
  { id: "demo-loja-a", name: "Loja Demo A" },
  { id: "demo-loja-b", name: "Loja Demo B" },
];

const PRODUCTS: [string, string, number, number | null][] = [
  ["Smartphone Exemplo X 128GB Preto", "Celulares", 149900, 199900],
  ["Smartphone Exemplo X 128GB Preto", "Celulares", 154900, 189900],
  ["Fritadeira Air Fryer Exemplo 4L", "Eletroportáteis", 34990, 49990],
  ["Fritadeira Air Fryer Exemplo 4L", "Eletroportáteis", 32990, null],
  ["Notebook Exemplo Pro 15 16GB 512GB SSD", "Informática", 389900, 459900],
  ['Smart TV Exemplo 50" 4K', "TVs", 219900, 279900],
  ["Fone Bluetooth Exemplo Buds", "Áudio", 12990, 19990],
  ["Cafeteira Expresso Exemplo", "Eletroportáteis", 45990, 59990],
  ["Monitor Exemplo 27 IPS", "Informática", 99900, 129900],
  ["Relógio Smartwatch Exemplo Fit", "Wearables", 29990, 39990],
];

async function clean() {
  const ids = STORES.map((s) => s.id);
  await prisma.product.deleteMany({ where: { storeId: { in: ids } } });
  await prisma.store.deleteMany({ where: { id: { in: ids } } });
  console.log("Dados de demonstração removidos.");
}

async function seed() {
  for (const s of STORES) {
    await prisma.store.upsert({ where: { id: s.id }, create: s, update: s });
  }
  const now = Date.now();
  for (const [i, [name, category, price, list]] of PRODUCTS.entries()) {
    const store = STORES[i % 2];
    const externalId = `demo-${i}`;
    const slug = `${slugify(name)}-demo-${i}`;
    const history = [1.12, 1.05, 1.08, 1].map((f, k) => ({
      priceCents: Math.round(price * f),
      listPriceCents: list,
      recordedAt: new Date(now - (3 - k) * 7 * 86_400_000),
    }));
    await prisma.product.upsert({
      where: { storeId_externalId: { storeId: store.id, externalId } },
      update: {},
      create: {
        externalId,
        storeId: store.id,
        slug,
        name,
        category,
        description: "Produto fictício para demonstração do layout.",
        productUrl: "https://example.com/produto-demo",
        priceCents: price,
        listPriceCents: list,
        discountPct: discountPct(price, list),
        priceHistory: { create: history },
      },
    });
  }
  console.log(`${PRODUCTS.length} produtos de demonstração criados.`);
}

(process.argv.includes("--clean") ? clean() : seed())
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
