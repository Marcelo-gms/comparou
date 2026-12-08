/**
 * Agendador em processo separado: `npm run worker` (`--now` roda sync + disparo já).
 * Alternativa para planos com pouca RAM: ENABLE_SCHEDULER=1 no site (ver src/lib/scheduler.ts).
 */
import "./load-env";
import { runDispatch, runSync, startScheduler } from "../src/lib/scheduler";

startScheduler();

if (process.argv.includes("--now")) void runSync().then(runDispatch);
