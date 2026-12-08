import Link from "next/link";
import { TelegramBanner } from "@/components/TelegramBanner";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Oferta não encontrada</h1>
      <p className="text-zinc-600">Ela pode ter expirado. Veja as ofertas atuais:</p>
      <Link href="/" className="inline-block rounded-xl bg-orange-600 px-5 py-2.5 font-semibold text-white">
        Ver ofertas
      </Link>
      <TelegramBanner variant="inline" source="404" />
    </div>
  );
}
