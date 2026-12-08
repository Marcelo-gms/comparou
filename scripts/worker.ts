/**
 * Processo agendador (node-cron). Rode ao lado do site: `npm run worker`.
 *
 * SYNC_CRON      padrão: a cada 3 horas
 * TELEGRAM_CRON  padrão: a cada 30 minutos, das 8h às 22h
 */
import "dotenv/config";
import cron from "node-cron";
import { dispatchOffers } from "../src/lib/dispatch";
import { syncAll } from "../src/lib/sync";

const SYNC_CRON = process.env.SYNC_CRON || "0 */3 * * *";
const TELEGRAM_CRON = process.env.TELEGRAM_CRON || "*/30 8-22 * * *";
const TIMEZONE = process.env.CRON_TZ || "America/Sao_Paulo";

let syncing = false;
let dispatching = false;

async function runSync() {
  if (syncing) return console.log("[worker] sync anterior ainda em andamento; pulando");
  syncing = true;
  try {
    const r = await syncAll();
    console.log(
      `[worker] sync: ${r.stores} lojas, ${r.coupons} cupons, ` +
        `${r.products.created} novos, ${r.products.updated} atualizados, ${r.products.priceChanges} mudanças de preço`,
    );
    if (r.errors.length) console.warn("[worker] erros no sync:", r.errors);
  } catch (err) {
    console.error("[worker] sync falhou:", err);
  } finally {
    syncing = false;
  }
}

async function runDispatch() {
  if (dispatching || syncing) return console.log("[worker] ocupado; disparo adiado");
  dispatching = true;
  try {
    const r = await dispatchOffers();
    const sent = r.results.filter((x) => x.ok).length;
    console.log(`[worker] telegram: ${sent}/${r.candidates} enviadas`);
    for (const fail of r.results.filter((x) => !x.ok)) console.warn("[worker] falha no envio:", fail);
  } catch (err) {
    console.error("[worker] disparo falhou:", err);
  } finally {
    dispatching = false;
  }
}

cron.schedule(SYNC_CRON, runSync, { timezone: TIMEZONE });
cron.schedule(TELEGRAM_CRON, runDispatch, { timezone: TIMEZONE });
console.log(`[worker] agendado: sync "${SYNC_CRON}", telegram "${TELEGRAM_CRON}" (${TIMEZONE})`);

if (process.argv.includes("--now")) void runSync().then(runDispatch);
