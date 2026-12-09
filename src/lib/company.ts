/** Dados da empresa exibidos no site (rodapé, páginas institucionais e dados estruturados). */
export const COMPANY = {
  name: "Comparou Ofertas",
  cnpj: "69.951.654/0001-05",
  email: "contatocomparouofertas@gmail.com",
} as const;

/** Data da última revisão das páginas legais (atualize ao alterar Privacidade ou Termos). */
export const LEGAL_UPDATED_AT = "9 de dezembro de 2026";

export const INSTITUTIONAL_LINKS = [
  { href: "/sobre", label: "Sobre" },
  { href: "/contato", label: "Contato" },
  { href: "/politica-de-privacidade", label: "Política de Privacidade" },
  { href: "/termos-de-uso", label: "Termos de Uso" },
] as const;
