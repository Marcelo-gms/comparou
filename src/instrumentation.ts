/**
 * Executado uma vez quando o servidor do Next inicia.
 * Com ENABLE_SCHEDULER=1, o próprio site roda o agendamento (sync + Telegram),
 * dispensando um segundo processo (`npm run worker`).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.ENABLE_SCHEDULER === "1") {
    const { startScheduler } = await import("./lib/scheduler");
    startScheduler();
  }
}
