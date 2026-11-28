import type { MetadataRoute } from "next";
import { publicSeoRequest } from "@/lib/storefront-public-seo";
import { collectionPath, menuCollectionSlugs, productPath, siteOrigin, validSlug } from "@/lib/storefront-url";

// The catalog must be queried at runtime, not during the static production build.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, navigation] = await Promise.all([
    publicSeoRequest("/storefront/products"),
    publicSeoRequest("/storefront/navigation?market=VN"),
  ]);
  if (!Array.isArray(products)) throw new Error("Invalid public catalog response");
  const base = siteOrigin();
  const slugs = [...new Set(products.map(row => row?.slug).filter(validSlug))] as string[];
  return [
    {url:base+"/",changeFrequency:"daily",priority:1},
    ...menuCollectionSlugs(navigation).map(slug => ({url:base+collectionPath(slug),changeFrequency:"daily" as const,priority:0.9})),
    ...slugs.map(slug => ({url:base+productPath(slug),changeFrequency:"weekly" as const,priority:0.8})),
  ];
}
