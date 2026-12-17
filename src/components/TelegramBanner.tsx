import { publicEnv } from "@/lib/env";
import { TelegramIcon } from "./TelegramIcon";

interface Props {
  /** "hero": faixa larga no topo; "inline": bloco no meio da listagem. */
  variant?: "hero" | "inline";
  source?: string;
}

/** CTA principal do funil Site -> Telegram. */
export function TelegramBanner({ variant = "hero", source = "banner" }: Props) {
  const href = publicEnv.telegramLink;

  if (variant === "inline") {
    return (
      <aside
        className="col-span-full flex flex-col items-center gap-4 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 to-white p-6 text-center sm:flex-row sm:text-left"
        data-cta={source}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#229ED9] text-white">
          <TelegramIcon className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="text-lg font-bold text-zinc-900">Receba ofertas relâmpago antes de todo mundo no nosso Telegram</p>
          <p className="text-sm text-zinc-600">As melhores quedas de preço chegam lá primeiro, muitas esgotam em minutos.</p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-ev="clique_telegram"
          data-local={source}
          className="inline-flex items-center gap-2 rounded-full bg-[#229ED9] px-5 py-2.5 font-semibold text-white transition hover:bg-[#1b8cc2]"
        >
          <TelegramIcon /> Entrar no canal grátis
        </a>
      </aside>
    );
  }

  return (
    <section className="bg-[#229ED9] text-white" data-cta={source}>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-3 text-center sm:flex-row sm:text-left">
        <p className="flex items-center gap-2 font-medium">
          <TelegramIcon className="hidden h-5 w-5 sm:block" />
          Receba ofertas relâmpago antes de todo mundo no nosso Telegram
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-ev="clique_telegram"
          data-local={source}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#229ED9] transition hover:bg-sky-50"
        >
          Quero receber
        </a>
      </div>
    </section>
  );
}
