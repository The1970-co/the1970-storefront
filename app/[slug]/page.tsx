import { notFound, permanentRedirect } from "next/navigation";
import { productPath, withQuery, type QueryParams } from "@/lib/storefront-url";
import { seoProduct } from "@/lib/storefront-public-seo";

// This route was used for legacy product URLs. Static routes still take precedence.
export default async function LegacyProductPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<QueryParams>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const product = await seoProduct(slug);
  if (!product || typeof product.slug !== "string") notFound();
  permanentRedirect(withQuery(productPath(product.slug), query));
}
