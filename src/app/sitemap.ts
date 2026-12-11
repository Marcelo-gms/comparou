import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { INSTITUTIONAL_LINKS } from "@/lib/company";
import { publicEnv } from "@/lib/env";
import { VISIBLE_PRODUCT } from "@/lib/visibility";

/** Gerado a cada requisição a partir do banco (não no build). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const products = await prisma.product.findMany({
    where: { available: true, ...VISIBLE_PRODUCT },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 45_000,
  });
  return [
    { url: publicEnv.siteUrl, changeFrequency: "hourly", priority: 1 },
    ...INSTITUTIONAL_LINKS.map((link) => ({
      url: `${publicEnv.siteUrl}${link.href}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...products.map((p) => ({
      url: `${publicEnv.siteUrl}/produto/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
