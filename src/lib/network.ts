import net from "node:net";

/**
 * O Node 20+ tenta IPv4 e IPv6 em paralelo ("happy eyeballs") e desiste de
 * cada endereço após 250 ms. Conexões com latência maior (ex.: api.telegram.org
 * levou ~260 ms a partir do Brasil) caem para o IPv6 e, se não houver rota
 * IPv6, o fetch falha com ETIMEDOUT. 2 s por tentativa resolve sem afetar o
 * caso normal. Importado pelos clientes de APIs externas.
 */
net.setDefaultAutoSelectFamilyAttemptTimeout(2_000);
