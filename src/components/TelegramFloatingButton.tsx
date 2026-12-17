import { publicEnv } from "@/lib/env";
import { TelegramIcon } from "./TelegramIcon";

export function TelegramFloatingButton() {
  return (
    <a
      href={publicEnv.telegramLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Entrar no canal de ofertas do Telegram"
      data-ev="clique_telegram"
      data-local="flutuante"
      className="group fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-[#229ED9] p-3.5 text-white shadow-lg shadow-sky-900/20 transition hover:bg-[#1b8cc2] sm:right-6 sm:bottom-6"
    >
      <TelegramIcon className="h-6 w-6" />
      <span className="hidden pr-1 text-sm font-semibold sm:inline">Ofertas no Telegram</span>
    </a>
  );
}
