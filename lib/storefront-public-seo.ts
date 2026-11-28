import { validSlug } from "./storefront-url";

type PublicRow = Record<string, unknown>;

export async function publicSeoRequest(path: string): Promise<unknown> {
  const base = (process.env.CORE_API_URL || process.env.NEXT_PUBLIC_CORE_API_URL || "http://localhost:3001").replace(/\/$/, "");
  const response = await fetch(`${base}${path}`, { cache: "no-store" });
  if (response.status === 404) return null;
  // Do not publish an empty sitemap or a permanent redirect on an upstream outage.
  if (!response.ok) throw new Error(`Storefront API ${response.status}: ${path}`);
  return response.json();
}

export async function seoProduct(slug: string): Promise<PublicRow | null> {
  if (!validSlug(slug)) return null;
  const value = await publicSeoRequest(`/storefront/products/${encodeURIComponent(slug)}`);
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as PublicRow;
  return validSlug(row.slug) && row.slug.toLowerCase() === slug.toLowerCase() ? row : null;
}

export function plainText(value: unknown): string {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
