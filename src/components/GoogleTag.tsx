import Script from "next/script";

/** Containers do Google, conforme o código do painel. Os dois leem o mesmo dataLayer. */
const GTM_IDS = ["GTM-M9XKDFCM", "GTM-WPGM6WC6"];

/**
 * Tags do Google, conforme o código do painel do Google.
 * Só carrega em produção, para o tráfego de desenvolvimento não poluir as estatísticas.
 */
export function GoogleTag() {
  if (process.env.NODE_ENV !== "production") return null;
  return (
    <>
      {GTM_IDS.map((id) => (
        <Script key={id} src={`https://www.googletagmanager.com/gtm.js?id=${id}`} strategy="afterInteractive" />
      ))}
      <Script id="google-tag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
      </Script>
    </>
  );
}
