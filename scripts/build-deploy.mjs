/**
 * Monta a pasta `deploy/` (e `deploy.zip`) pronta para enviar à hospedagem.
 *
 * O servidor de produção não precisa de `npm install` nem de `next build`
 * (o plano Node Start tem só 256 MB de RAM; o build precisa de ~1 GB):
 *
 *   deploy/
 *     start.js              -> ARQUIVO DE INICIALIZAÇÃO no painel (usa process.env.PORT)
 *     server.js             -> servidor do Next (chamado pelo start.js)
 *     scripts/worker.mjs    -> agendador separado (opcional, planos com mais RAM)
 *     scripts/sync.mjs, dispatch.mjs, test-telegram.mjs  (comandos avulsos)
 *     schema.sql            -> cria todas as tabelas (primeira instalação)
 *     migrations/           -> atualizações incrementais do banco
 *     ecosystem.config.cjs  -> configuração PM2
 *     .env.example          -> copie para .env no servidor e preencha
 *     .npmrc                -> impede que um `npm install` acidental apague node_modules
 *
 * Uso: npm run build:deploy
 * As variáveis NEXT_PUBLIC_* entram no código NO BUILD: defina os valores de
 * produção em `.env.production` (ou no `.env`) antes de rodar.
 */
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "deploy");
const allowLocalhost = process.argv.includes("--allow-localhost");

// 1. Confere as variáveis públicas, carregadas como o `next build` carrega.
const { combinedEnv } = nextEnv.loadEnvConfig(root, false);
const siteUrl = combinedEnv.NEXT_PUBLIC_SITE_URL ?? "";
const telegramLink = combinedEnv.NEXT_PUBLIC_TELEGRAM_LINK ?? "";
console.log(`NEXT_PUBLIC_SITE_URL      = ${siteUrl || "(vazio)"}`);
console.log(`NEXT_PUBLIC_TELEGRAM_LINK = ${telegramLink || "(vazio)"}`);
console.log(`NEXT_PUBLIC_SITE_NAME     = ${combinedEnv.NEXT_PUBLIC_SITE_NAME ?? "(padrão)"}`);
if (!allowLocalhost && (!siteUrl || /localhost|127\.0\.0\.1/.test(siteUrl))) {
  console.error(
    "\nNEXT_PUBLIC_SITE_URL aponta para localhost. Defina o domínio real em .env.production\n" +
      "(ex.: NEXT_PUBLIC_SITE_URL=https://comparou.com.br) ou rode com --allow-localhost para um teste.",
  );
  process.exit(1);
}

// 2. Build do Next (gera .next/standalone).
rmSync(out, { recursive: true, force: true });
execSync("npx next build", { cwd: root, stdio: "inherit" });

// 3. Servidor standalone + arquivos estáticos.
cpSync(path.join(root, ".next/standalone"), out, { recursive: true, verbatimSymlinks: true });
cpSync(path.join(root, ".next/static"), path.join(out, ".next/static"), { recursive: true });
cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });
// Segredos nunca vão no pacote: o .env é criado no servidor.
for (const f of readdirSync(out)) if (f.startsWith(".env")) rmSync(path.join(out, f));

// Arquivo de inicialização: é o que se escolhe no painel da hospedagem.
writeFileSync(
  path.join(out, "start.js"),
  `/**
 * Arquivo de inicialização do Comparou (escolha este no painel da hospedagem).
 * O painel define a porta em process.env.PORT, e o app escuta nela.
 * O .env desta pasta é carregado pelo server.js.
 */
const port = process.env.PORT;
if (!port) {
  console.error("[comparou] A variável de ambiente PORT não foi definida. Configure-a no painel da hospedagem.");
  process.exit(1);
}
// No Linux, HOSTNAME costuma conter o nome da máquina. O Next usaria esse valor
// como endereço de escuta, e o proxy do painel (127.0.0.1:PORT) não alcançaria
// o app. Escutamos em todas as interfaces, salvo se BIND_HOST disser outra coisa.
process.env.HOSTNAME = process.env.BIND_HOST || "0.0.0.0";
process.env.NODE_ENV = "production";
console.log("[comparou] iniciando na porta " + port);
require("./server.js");
`,
);

// package.json mínimo: o do projeto tem devDependencies e um postinstall
// (prisma generate) que não fazem sentido aqui.
writeFileSync(
  path.join(out, "package.json"),
  JSON.stringify(
    {
      name: "comparou",
      private: true,
      description: "Pacote de produção gerado por npm run build:deploy. NÃO rode npm install aqui.",
      scripts: { start: "node start.js" },
      engines: { node: ">=20.9" },
    },
    null,
    2,
  ) + "\n",
);
// Os node_modules do standalone são enxutos e não estão no package.json: um
// `npm install` os apagaria (testado). Com dry-run, o npm só simula.
writeFileSync(path.join(out, ".npmrc"), "# Pacote de produção: não instale nada aqui.\ndry-run=true\n");

// 4. Worker e comandos em arquivos únicos (rodam com `node`, sem tsx nem node_modules).
mkdirSync(path.join(out, "scripts"), { recursive: true });
await build({
  entryPoints: ["worker", "sync", "dispatch", "test-telegram"].map((n) => path.join(root, `scripts/${n}.ts`)),
  outdir: path.join(out, "scripts"),
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  // Algumas dependências são CommonJS e usam require/__dirname.
  banner: {
    js: [
      'import { createRequire as __cr } from "node:module";',
      'import { fileURLToPath as __fu } from "node:url";',
      'import { dirname as __dn } from "node:path";',
      "const require = __cr(import.meta.url);",
      "const __filename = __fu(import.meta.url);",
      "const __dirname = __dn(__filename);",
    ].join("\n"),
  },
  tsconfig: path.join(root, "tsconfig.json"),
  logLevel: "warning",
});

// 5. SQL do banco, exemplo de .env e configuração PM2.
// schema.sql: instalação do zero (todas as tabelas). ENGINE=InnoDB explícito porque
// há servidores com MyISAM como padrão (sem chaves estrangeiras nem transações).
const schemaSql = execSync("npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script", {
  cwd: root,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
}).replace(/^\) DEFAULT CHARACTER SET/gm, ") ENGINE=InnoDB DEFAULT CHARACTER SET");
writeFileSync(
  path.join(out, "schema.sql"),
  "-- Instalação do zero do banco do Comparou (gerado por npm run build:deploy).\n" +
    "-- Para atualizar um banco existente, use só as pastas novas em migrations/.\n\n" +
    schemaSql,
);
// migrations/: atualizações incrementais, aplicadas em ordem nos bancos já instalados.
cpSync(path.join(root, "prisma/migrations"), path.join(out, "migrations"), { recursive: true });
cpSync(path.join(root, ".env.example"), path.join(out, ".env.example"));
writeFileSync(
  path.join(out, "ecosystem.config.cjs"),
  `// PM2: pm2 start ecosystem.config.cjs  (ou configure pelo painel da hospedagem)
// Um app só: o site também roda o agendamento quando ENABLE_SCHEDULER=1 no .env.
// Em planos com mais RAM, dá para usar o worker separado (descomente abaixo e
// deixe ENABLE_SCHEDULER=0 no site, para não enviar ofertas em dobro).
module.exports = {
  apps: [
    {
      name: "comparou",
      script: "start.js",
      node_args: "--max-old-space-size=96",
      env: { NODE_ENV: "production", PORT: process.env.PORT || 3000 },
      max_memory_restart: "230M",
    },
    // {
    //   name: "comparou-worker",
    //   script: "scripts/worker.mjs",
    //   node_args: "--max-old-space-size=64",
    //   env: { NODE_ENV: "production" },
    // },
  ],
};
`,
);

// 6. Zip para upload pelo gerenciador de arquivos.
const zipPath = path.join(root, "deploy.zip");
rmSync(zipPath, { force: true });
if (existsSync("/usr/bin/zip") || existsSync("/bin/zip")) {
  execSync(`zip -qry "${zipPath}" .`, { cwd: out });
  console.log(`\nPacote pronto: deploy/ e deploy.zip`);
} else {
  console.log(`\nPacote pronto em deploy/ (zip não encontrado: compacte a pasta manualmente).`);
}
