// Keep URL construction independent of the presentation and CMS layout.
export type QueryParams = Record<string, string | string[] | undefined>;

export function validSlug(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 240 &&
    /^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*$/u.test(value);
}

export function productPath(slug: string): string {
  return `/products/${encodeURIComponent(slug)}`;
}

export function collectionPath(slug: string): string {
  return `/collections/${encodeURIComponent(slug)}`;
}

export function withQuery(path: string, query: QueryParams): string {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(query)) {
    if (typeof values === "string") params.append(key, values);
    else if (Array.isArray(values)) for (const value of values) params.append(key, value);
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

// Canonical Vietnam domain. Set SEO_VN_ORIGIN only when moving the public site.
// Never reflect an arbitrary request Host into SEO metadata.
export function siteOrigin(): string {
  try {
    const url = new URL(process.env.SEO_VN_ORIGIN || "https://web.the1970.co");
    if (url.protocol === "https:") return url.origin;
  } catch { /* use the known production site */ }
  return "https://web.the1970.co";
}

export function collectionSlugFromLink(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/collections/")) return null;
  const match = /^\/collections\/([^/?#]+)\/?(?:[?#].*)?$/.exec(value);
  if (!match) return null;
  try {
    const slug = decodeURIComponent(match[1]);
    return validSlug(slug) ? slug : null;
  } catch { return null; }
}

export function menuCollectionSlugs(value: unknown): string[] {
  const result = new Set<string>(["all"]);
  const root = value as {items?: unknown[]; publishedConfig?: {items?: unknown[]}} | null;
  const items = root?.items ?? root?.publishedConfig?.items;
  function add(link: unknown) {
    const slug = collectionSlugFromLink(link);
    if (slug) result.add(slug);
  }
  if (Array.isArray(items)) for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const row = item as {enabled?: boolean; link?: string; columns?: Array<{links?: Array<{link?: string;enabled?: boolean}>}>; promos?: Array<{link?: string;enabled?: boolean}>};
    if (row.enabled === false) continue;
    add(row.link);
    if (Array.isArray(row.columns)) for (const col of row.columns) {
      if (Array.isArray(col?.links)) for (const link of col.links) if (link?.enabled !== false) add(link?.link);
    }
    if (Array.isArray(row.promos)) for (const promo of row.promos) if (promo?.enabled !== false) add(promo?.link);
  }
  return [...result];
}
