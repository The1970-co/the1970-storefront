import { storefrontLanguage } from "@/lib/storefront-language-server";
import { productNameForLanguage } from "@/lib/localized-product-name";
import { publicSeoRequest } from "@/lib/storefront-public-seo";
import { headers } from "next/headers";
import { getPublicWebsiteSettings } from "@/lib/website-settings";
import { getProducts } from "@/lib/core-api";
import { marketFromHost } from "@/lib/market";
import { getHomepageConfig, getLandingConfig } from "@/lib/homepage-api";
import StorefrontHomeClient, {
  type HomeProduct,
} from "@/components/StorefrontHomeClient";
import "@/app/storefront-editorial.css";
import {notFound} from "next/navigation";

function resolveHomepageMarket(hostValue: string) {
  const hostname = String(hostValue || "")
    .split(":")[0]
    .trim()
    .toLowerCase();

  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1";

  const isVietnam =
    isLocal ||
    hostname === "web.the1970.co" ||
    hostname === "the1970.vn" ||
    hostname === "www.the1970.vn";

  return isVietnam ? "VN" : "INTERNATIONAL";
}

export default async function WebsitePage({landingSlug,preview=false}:{landingSlug?:string;preview?:boolean}={}) {
  const [h,language]=await Promise.all([headers(),storefrontLanguage()]);
  const host = h.get("host") || "";

  const detectedMarket = marketFromHost(host);
  const homepageMarket = detectedMarket.code==="INTL"?"INTERNATIONAL":"VN";

  const catalogMarket =
    homepageMarket === "VN"
      ? "VN"
      : detectedMarket.code;

  const [raw, homepage, websiteSettings, navigation] = await Promise.all([
    getProducts(catalogMarket,true),
    landingSlug?getLandingConfig(landingSlug):getHomepageConfig(homepageMarket),
    getPublicWebsiteSettings(homepageMarket),
    publicSeoRequest(`/storefront/navigation?market=${encodeURIComponent(homepageMarket)}`).catch(() => null),
  ]);

  if(landingSlug&&!homepage&&!preview)notFound();
  const products: HomeProduct[] = raw.map((p) => {
    const prices = p.variants
      .map((v) => Number(v.price || 0))
      .filter(
        (x) =>
          Number.isFinite(x) &&
          x > 0,
      );

    const price = prices.length
      ? Math.min(...prices)
      : 0;

    const inStock = p.variants.some(
      (v) => Number(v.stock || 0) > 0,
    );

    const firstColor =
      p.variants.find((v) => v.color)
        ?.color || "";

    return {
      ...p,
      id: p.id,
      slug: p.slug,
      name: productNameForLanguage(p,language),
      description: language==="en" && "descriptionEn" in p && typeof p.descriptionEn==="string" && p.descriptionEn.trim() ? p.descriptionEn : p.description,
      imageUrl: p.imageUrl,
      spin360: p.spin360,
      category: p.category,
      websiteCategorySlugs: p.websiteCategorySlugs,
      publishedAt: p.publishedAt,
      price,
      color: firstColor,
      inStock,
    };
  });

  return (
    <StorefrontHomeClient
      products={products}
      market={catalogMarket}
      cartEnabled={websiteSettings.cartEnabled}
      homepage={homepage}
      landing={!!landingSlug}
      navigation={navigation}
      language={language}
    />
  );
}
