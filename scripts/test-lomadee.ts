/**
 * Testa a integração com a Lomadee: busca produtos e mostra o resultado normalizado.
 * Uso: npm run lomadee:test -- "air fryer"
 */
import "dotenv/config";
import { buildDeepLink, listProducts, LomadeeError, normalizeProduct } from "../src/lib/lomadee";
import { formatBRL } from "../src/lib/format";

async function main() {
  const search = process.argv[2] ?? "notebook";
  console.log(`Buscando "${search}" na Lomadee...\n`);

  const { data } = await listProducts({ search, limit: 5, isAvailable: true });
  console.log(`${data.length} produto(s) retornado(s).\n`);

  for (const raw of data) {
    const p = normalizeProduct(raw);
    if (!p) {
      console.log(`- [ignorado: sem preço/URL] ${raw.name}`);
      continue;
    }
    const from = p.listPriceCents ? ` (de ${formatBRL(p.listPriceCents)}, -${p.discountPct}%)` : "";
    console.log(`- ${p.name}`);
    console.log(`  ${formatBRL(p.priceCents)}${from} | loja ${p.storeId} | categoria: ${p.category ?? "—"}`);
    console.log(`  imagem: ${p.imageUrl ?? "—"}`);
    console.log(`  afiliado: ${buildDeepLink(p.productUrl, "teste")}\n`);
  }

  if (process.argv.includes("--raw") && data[0]) {
    console.log("Primeiro item bruto:\n", JSON.stringify(data[0], null, 2));
  }
}

main().catch((err) => {
  if (err instanceof LomadeeError) console.error(`Erro ${err.status} (${err.code ?? "sem código"}): ${err.message}`);
  else console.error(err);
  process.exit(1);
});
