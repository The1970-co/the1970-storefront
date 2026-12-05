export type StorefrontLanguage = "vi" | "en";
export const LANGUAGE_COOKIE = "the1970_language";

export function resolveLanguage(preference: string | undefined, country: string | null, acceptLanguage: string | null): StorefrontLanguage {
  if (preference === "vi" || preference === "en") return preference;
  const region = country?.trim().toUpperCase();
  if (region && /^[A-Z]{2}$/.test(region) && !["XX","ZZ","EU"].includes(region)) return region === "VN" ? "vi" : "en";

  const languages = (acceptLanguage ?? "").split(",").map(entry => {
    const [tag, quality] = entry.trim().toLowerCase().split(";");
    return { tag, score: quality === undefined ? 1 : Number(quality.trim().replace(/^q=/,"")) };
  }).filter(entry => entry.score > 0 && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(entry.tag))
    .sort((a,b)=>b.score-a.score);
  const primary = languages[0]?.tag;
  if (!primary) return "vi";
  return primary === "vi" || primary.startsWith("vi-") || primary.endsWith("-vn") ? "vi" : "en";
}
