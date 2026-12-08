/**
 * Carrega o .env da raiz do app, relativo a este arquivo (e não à pasta de onde
 * o comando foi chamado). Funciona em dev (scripts/*.ts -> raiz do projeto) e no
 * pacote de produção (scripts/*.mjs -> pasta da aplicação).
 * Deve ser o PRIMEIRO import de cada script.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env"), quiet: true });
