import Script from "next/script";

const GTM_ID = "GTM-M9XKDFCM";

/**
 * Tag do Google (container GTM-M9XKDFCM), conforme o código do painel do Google.
 * Só carrega em produção, para o tráfego de desenvolvimento não poluir as estatísticas.
 */
export function GoogleTag() {
  if (process.env.NODE_ENV !== "production") return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} strategy="afterInteractive" />
      <Script id="google-tag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
      </Script>
    </>
  );
}
