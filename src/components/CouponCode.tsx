"use client";

import { useState } from "react";
import { track } from "./Analytics";

interface CouponCodeProps {
  code: string;
  name: string;
  /** "válido até 20/12" ou "sem validade informada", formatado no servidor. */
  validity: string;
  store: string;
  productId: number;
}

export function CouponCode({ code, name, validity, store, productId }: CouponCodeProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Sem permissão de área de transferência: o código continua visível para copiar à mão.
      return;
    }
    setCopied(true);
    track("copiar_cupom", { cupom: code, loja: store, produto_id: productId });
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <code className="rounded-lg border border-dashed border-brand-orange/60 bg-white px-2 py-1 font-bold text-zinc-900">
        {code}
      </code>
      <button
        type="button"
        onClick={copy}
        className="rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {copied ? "Copiado!" : "Copiar código"}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `Cupom ${code} copiado` : ""}
      </span>
      <span className="w-full text-xs text-zinc-600">
        {name} <span className="text-zinc-400">({validity})</span>
      </span>
    </li>
  );
}
