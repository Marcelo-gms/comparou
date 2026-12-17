"use client";

import { useEffect } from "react";

/**
 * Eventos para o GTM/GA4 via dataLayer.
 * Cliques: qualquer elemento com `data-ev="nome_do_evento"` envia o evento; os
 * outros atributos `data-*` dele viram parâmetros (ex.: data-produto_id -> produto_id).
 * Toda chamada leva as UTMs da entrada da sessão (utm_source/medium/campaign).
 */

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
const UTM_STORAGE = "comparou_utm";

function sessionUtms(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(UTM_STORAGE) ?? "{}");
  } catch {
    return {};
  }
}

export function track(event: string, params: Record<string, unknown> = {}) {
  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  (w.dataLayer ??= []).push({ event, ...params, ...sessionUtms() });
}

export function Analytics() {
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const utms = Object.fromEntries(UTM_KEYS.flatMap((k) => (query.get(k) ? [[k, query.get(k)]] : [])));
    // Um link novo com UTM substitui a origem da sessão; sem UTM, mantém a anterior.
    if (Object.keys(utms).length) sessionStorage.setItem(UTM_STORAGE, JSON.stringify(utms));

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-ev]");
      if (!el) return;
      const { ev, ...params } = el.dataset;
      if (ev) track(ev, params);
    };
    // Captura: registra antes de o link abrir a loja ou trocar de página.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

/** Envia um evento ao montar (ex.: `busca` na página de resultados). */
export function TrackEvent({ event, params }: { event: string; params: Record<string, string | number> }) {
  const key = JSON.stringify(params);
  useEffect(() => {
    track(event, JSON.parse(key));
  }, [event, key]);
  return null;
}
