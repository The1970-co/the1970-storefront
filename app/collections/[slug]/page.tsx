import { storefrontLanguage } from "@/lib/storefront-language-server";
import { productNameForLanguage } from "@/lib/localized-product-name";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { collectionPath, siteOrigin, validSlug } from "@/lib/storefront-url";
import ProductCard from "@/components/ProductCard";
import { getProducts } from "@/lib/core-api";
import { marketFromHost } from "@/lib/market";
import { publicSeoRequest } from "@/lib/storefront-public-seo";
import { includedCollectionSlugs } from "@/lib/website-collection-tree";

function normalizeCollectionSlug(value: string) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const slug = normalizeCollectionSlug((await params).slug);
  if (!validSlug(slug)) return {robots:{index:false}};
  return {alternates:{canonical:siteOrigin()+collectionPath(slug)}};
}

export default async function Collection({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const slug = normalizeCollectionSlug(rawSlug);

  const [h,language]=await Promise.all([headers(),storefrontLanguage()]);
  const market = marketFromHost(h.get("host") || "");

  let products = await getProducts(market.code);

  if (!["all", "sale"].includes(slug)) {
    // Use published navigation: adding or moving a menu child needs no product migration.
    const navigation = await publicSeoRequest(`/storefront/navigation?market=${encodeURIComponent(market.code)}`)
      .catch(error => { console.error("[collections] Navigation unavailable", error); return null; });
    const accepted = includedCollectionSlugs(slug, navigation);
    products = products.filter(product => Array.isArray(product.websiteCategorySlugs) &&
      product.websiteCategorySlugs.some(value => accepted.has(value.trim().toLowerCase())));
  }

  return (
    <main className="section wrap">
      <div className="eyebrow">COLLECTION</div>

      <h2
        style={{
          fontFamily: "Georgia, serif",
          fontWeight: 400,
          fontSize: 44,
        }}
      >
        {slug.replaceAll("-", " ").toUpperCase()}
      </h2>

      <div className="grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            p={{...product,name:productNameForLanguage(product,language)}}
            market={market.code}
          />
        ))}
      </div>
    </main>
  );
}
