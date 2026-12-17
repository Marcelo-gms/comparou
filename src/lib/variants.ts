/**
 * Variantes e "mesmo produto" a partir do nome.
 * A Lomadee manda cada cor/voltagem como um produto separado (URL própria e
 * sem chave de agrupamento), então a comparação é por tokens do nome.
 */

const COLORS =
  "preto preta branco branca azul vermelho vermelha verde amarelo amarela rosa pink black white red blue green " +
  "cinza grafite prata dourado dourada bege marrom roxo roxa lilas laranja inox nude vinho marinho caqui creme " +
  "chumbo gold silver gray grey violeta coral mostarda turquesa rose bronze titanio cobre fucsia salmao " +
  "claro clara escuro escura colorido colorida";
const SIZES = "pp p m g gg xg xgg eg egg u unico tamanho tam solteiro casal queen king";
const VARIANT_WORDS = new Set(`${COLORS} ${SIZES} bivolt cor`.split(" "));
const STOPWORDS = new Set("de da do das dos e com para a o em por sem the".split(" "));

const UNITS: Record<string, string> = {
  litros: "l", litro: "l", l: "l", ml: "ml", w: "w", watts: "w", watt: "w", v: "v", gb: "gb", tb: "tb", mb: "mb",
  hp: "hp", mm: "mm", cm: "cm", kg: "kg", g: "g", pol: "pol", polegadas: "pol", pecas: "pecas", lugares: "lugares",
  portas: "portas", bocas: "bocas", funcoes: "funcoes", meses: "meses", anos: "anos",
};

function plain(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Tokens do nome sem cor, tamanho e voltagem; números colados à unidade ("1550 W" -> "1550w"). */
export function baseTokens(name: string): Set<string> {
  const text = plain(name)
    .replace(/\b(110|127|220|240)\s*(v|volts?)\b/g, " ")
    .replace(/(\d+)\s*"/g, "$1pol")
    .replace(
      /(\d+(?:[.,]\d+)?)\s*(litros?|l|ml|watts?|w|v|gb|tb|mb|hp|mm|cm|kg|g|pol|polegadas|pecas|lugares|portas|bocas|funcoes|meses|anos)\b/g,
      (_, n: string, u: string) => `${n}${UNITS[u] ?? u}`,
    );
  const tokens = text
    .split(/[\s,/()+|;:]+/)
    .map((t) => t.replace(/^[.\-–—]+|[.\-–—]+$/g, ""))
    .filter((t) => t && !STOPWORDS.has(t) && !VARIANT_WORDS.has(t));
  return new Set(tokens);
}

const SPEC = /^(\d+(?:[.,]\d+)?)([a-z]*)$/;

/** Especificações com unidade diferente (5l x 12l, 128gb x 256gb) = produtos diferentes. */
function specsConflict(a: Set<string>, b: Set<string>): boolean {
  const specs = (s: Set<string>) => {
    const m = new Map<string, Set<string>>();
    for (const t of s) {
      const x = SPEC.exec(t);
      if (x) (m.get(x[2]) ?? m.set(x[2], new Set()).get(x[2])!).add(x[1]);
    }
    return m;
  };
  const sa = specs(a);
  const sb = specs(b);
  for (const [unit, va] of sa) {
    const vb = sb.get(unit);
    if (vb && (va.size !== vb.size || [...va].some((v) => !vb.has(v)))) return true;
  }
  return false;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

const isCode = (t: string) => t.length >= 3 && /[a-z]/.test(t) && /\d/.test(t) && !SPEC.test(t) && !/^\d+x\d+/.test(t);

/** Código de modelo: letras e dígitos juntos (BFR40PI, BX-A511CH, XD7). */
export function modelCodes(name: string): string[] {
  return [...baseTokens(name)].filter(isCode);
}

/** Variantes têm os mesmos códigos de modelo (Honor XD7 x X7C, Lenovo 82BS… x 82VY… são outros produtos). */
function codesConflict(a: Set<string>, b: Set<string>): boolean {
  const ca = [...a].filter(isCode);
  const cb = [...b].filter(isCode);
  return ca.length !== cb.length || ca.some((c) => !b.has(c));
}

function variantOf(a: Set<string>, b: Set<string>): boolean {
  return !specsConflict(a, b) && !codesConflict(a, b) && jaccard(a, b) >= 0.75;
}

/** Mesmo produto em outra loja: os códigos de modelo de um estão todos no outro e o nome é parecido. */
export function isSameModel(a: string, b: string): boolean {
  const ta = baseTokens(a);
  const tb = baseTokens(b);
  const ca = [...ta].filter(isCode);
  const cb = [...tb].filter(isCode);
  const shared = ca.filter((c) => tb.has(c)).length;
  return (
    shared > 0 && (shared === ca.length || shared === cb.length) && !specsConflict(ta, tb) && jaccard(ta, tb) >= 0.5
  );
}

interface Groupable {
  id: number;
  name: string;
  storeId: string;
}

/**
 * Agrupa variantes da mesma loja. O agrupamento é feito em ordem de id (estável
 * entre páginas e ordenações); os grupos e seus membros saem na ordem da entrada,
 * então group[0] é o melhor colocado na ordenação atual.
 */
export function groupVariants<T extends Groupable>(items: T[]): T[][] {
  const seeds = new Map<string, { tokens: Set<string>; group: number }[]>();
  const groupOf = new Map<number, number>();
  let next = 0;
  for (const item of [...items].sort((a, b) => a.id - b.id)) {
    const tokens = baseTokens(item.name);
    const storeSeeds = seeds.get(item.storeId) ?? seeds.set(item.storeId, []).get(item.storeId)!;
    const seed = storeSeeds.find((s) => variantOf(s.tokens, tokens));
    if (seed) groupOf.set(item.id, seed.group);
    else {
      storeSeeds.push({ tokens, group: next });
      groupOf.set(item.id, next++);
    }
  }
  const groups = new Map<number, T[]>();
  for (const item of items) {
    const g = groupOf.get(item.id)!;
    (groups.get(g) ?? groups.set(g, []).get(g)!).push(item);
  }
  return [...groups.values()];
}

/** Rótulo curto de cada variante: as palavras que não se repetem em todas ("Pink", "127V"). */
export function variantLabels(names: string[]): string[] {
  const words = names.map((n) => n.split(/[\s,/()]+/).filter((w) => w && w !== "-"));
  const norm = (w: string) => plain(w).replace(/^[.\-–—]+|[.\-–—]+$/g, "");
  const sets = words.map((ws) => new Set(ws.map(norm)));
  return words.map((ws, i) => {
    const label = ws.filter((w) => !sets.every((s) => s.has(norm(w)))).join(" ");
    const text = label || names[i];
    return text.length > 32 ? `${text.slice(0, 31)}…` : text;
  });
}

/**
 * Reordena para que nenhuma chave (loja, categoria…) ocupe mais que `maxRun`
 * posições seguidas. `keys` devolve as chaves do item, na mesma ordem para todos.
 */
export function diversify<T>(items: T[], keys: (item: T) => string[], maxRun = 2, lookahead = 50): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length) {
    const recent = out.slice(-maxRun).map(keys);
    const blocked = recent.length === maxRun ? recent[0].map((k, i) => (recent.every((r) => r[i] === k) ? k : null)) : [];
    const ok = (x: T) => keys(x).every((k, i) => blocked[i] == null || k !== blocked[i]);
    const i = Math.max(rest.slice(0, lookahead).findIndex(ok), 0);
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}
