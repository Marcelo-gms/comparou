import { z } from "zod";

/**
 * Leitura validada das variáveis de ambiente do servidor.
 * Cada grupo é validado só quando usado, para que o site rode
 * mesmo sem as credenciais do Telegram configuradas, por exemplo.
 */

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const intWithDefault = (def: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? Number(v) : def))
    .pipe(z.number().int().nonnegative());

function parse<T extends z.ZodType>(schema: T, group: string): z.infer<T> {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas (${group}): ${missing}. Veja o .env.example.`);
  }
  return result.data;
}

export function lomadeeEnv() {
  return parse(
    z.object({
      LOMADEE_API_KEY: z.string().min(1),
      LOMADEE_CHANNEL_ID: z.string().min(1),
      LOMADEE_API_URL: optionalString,
      LOMADEE_SYNC_SEARCH_TERMS: optionalString,
      LOMADEE_SYNC_MAX_PAGES: intWithDefault(1),
    }),
    "Lomadee",
  );
}

export function telegramEnv() {
  return parse(
    z.object({
      TELEGRAM_BOT_TOKEN: z.string().min(1),
      TELEGRAM_CHAT_ID: z.string().min(1),
      TELEGRAM_MIN_DISCOUNT: intWithDefault(15),
      TELEGRAM_PRICE_DROP_PCT: intWithDefault(10),
      TELEGRAM_MAX_POSTS_PER_RUN: intWithDefault(5),
    }),
    "Telegram",
  );
}

/** Valores públicos (também disponíveis no browser via NEXT_PUBLIC_*). */
export const publicEnv = {
  telegramLink: process.env.NEXT_PUBLIC_TELEGRAM_LINK || "https://t.me",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  siteName: process.env.NEXT_PUBLIC_SITE_NAME || "Comparou",
};
