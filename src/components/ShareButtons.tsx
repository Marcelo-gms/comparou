"use client";

import { useState } from "react";
import { track } from "./Analytics";

interface ShareButtonsProps {
  /** URL canônica do produto, sem UTM. */
  url: string;
  title: string;
  productId: number;
}

const withUtm = (url: string, source: string) =>
  `${url}?utm_source=${source}&utm_medium=share&utm_campaign=produto`;

export function ShareButtons({ url, title, productId }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const text = `${title} no Comparou`;
  const networks = [
    { id: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${text}: ${withUtm(url, "whatsapp")}`)}` },
    {
      id: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(withUtm(url, "telegram"))}&text=${encodeURIComponent(text)}`,
    },
    {
      id: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(withUtm(url, "facebook"))}`,
    },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(withUtm(url, "copiar_link"));
    } catch {
      return;
    }
    setCopied(true);
    track("compartilhar", { rede: "copiar_link", produto_id: productId });
    setTimeout(() => setCopied(false), 2500);
  }

  const btn =
    "rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-brand/50 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-zinc-500">Compartilhar:</span>
      {networks.map((n) => (
        <a
          key={n.id}
          href={n.href}
          target="_blank"
          rel="noopener noreferrer"
          data-ev="compartilhar"
          data-rede={n.id}
          data-produto_id={productId}
          className={btn}
        >
          {n.label}
        </a>
      ))}
      <button type="button" onClick={copyLink} className={btn}>
        {copied ? "Link copiado!" : "Copiar link"}
      </button>
    </div>
  );
}
