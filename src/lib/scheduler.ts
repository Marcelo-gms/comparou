/**
 * Agendamento das tarefas (node-cron). Roda em um destes lugares:
 * - dentro do próprio site, com ENABLE_SCHEDULER=1 (src/instrumentation.ts):
 *   um processo só, ideal para planos com pouca RAM;
 * - em um processo separado: `npm run worker` (scripts/worker.ts).
 * Nunca ligue os dois ao mesmo tempo: as ofertas seriam enviadas em dobro.
 *
 * SYNC_CRON      padrão: a cada 3 horas
 * TELEGRAM_CRON  padrão: a cada 30 minutos, das 8h às 22h
 * CRON_TZ        padrão: America/Sao_Paulo
 */
import cron from "node-cron";
import { dispatchOffers } from "./dispatch";
import { syncAll } from "./sync";

const globalForScheduler = globalThis as unknown as { schedulerStarted?: boolean };

let syncing = false;
let dispatching = false;

export async function runSync() {
  if (syncing) return console.log("[agendador] sync anterior ainda em andamento; pulando");
  syncing = true;
  try {
    const r = await syncAll();
    console.log(
      `[agendador] sync: ${r.stores} lojas, ${r.coupons} cupons, ` +
        `${r.products.created} novos, ${r.products.updated} atualizados, ${r.products.priceChanges} mudanças de preço`,
    );
    if (r.errors.length) console.warn("[agendador] erros no sync:", r.errors);
  } catch (err) {
    console.error("[agendador] sync falhou:", err);
  } finally {
    syncing = false;
  }
}

export async function runDispatch() {
  if (dispatching || syncing) return console.log("[agendador] ocupado; disparo adiado");
  dispatching = true;
  try {
    const r = await dispatchOffers();
    const sent = r.results.filter((x) => x.ok).length;
    console.log(`[agendador] telegram: ${sent}/${r.candidates} enviadas`);
    for (const fail of r.results.filter((x) => !x.ok)) console.warn("[agendador] falha no envio:", fail);
  } catch (err) {
    console.error("[agendador] disparo falhou:", err);
  } finally {
    dispatching = false;
  }
}

/** Agenda sync e disparo. Idempotente: chamar duas vezes não duplica. */
export function startScheduler() {
  if (globalForScheduler.schedulerStarted) return;
  globalForScheduler.schedulerStarted = true;

  const syncCron = process.env.SYNC_CRON || "0 */3 * * *";
  const telegramCron = process.env.TELEGRAM_CRON || "*/30 8-22 * * *";
  const timezone = process.env.CRON_TZ || "America/Sao_Paulo";

  cron.schedule(syncCron, runSync, { timezone });
  cron.schedule(telegramCron, runDispatch, { timezone });
  console.log(`[agendador] ativo: sync "${syncCron}", telegram "${telegramCron}" (${timezone})`);
}
