import type { CSSProperties } from "react";
import { collectionSlugFromLink, normalizeCollectionLayout, normalizeCollectionLayouts } from "@/lib/collection-layout";
import styles from "./collection-layout.module.css";
import { storefrontLanguage } from "@/lib/storefront-language-server";
import { productNameForLanguage } from "@/lib/localized-product-name";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { collectionPath, siteOrigin, validSlug } from "@/lib/storefront-url";
import CollectionProducts from "@/components/CollectionProducts";
import { getPublicWebsiteSettings } from "@/lib/website-settings";
import { getProducts } from "@/lib/core-api";
import { marketFromHost } from "@/lib/market";
import { publicSeoRequest } from "@/lib/storefront-public-seo";
import { includedCollectionSlugs } from "@/lib/website-collection-tree";

type NavigationLink = { link?: string; labelVi?: string; labelEn?: string };
type CollectionNavigation = {
  items?: (NavigationLink & { columns?: { links?: NavigationLink[] }[] })[];
  settings?: { collectionLayouts?: unknown };
};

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

  const [catalog, navigation, websiteSettings] = await Promise.all([
    getProducts(market.code, true),
    publicSeoRequest(`/storefront/navigation?market=${encodeURIComponent(market.code)}`)
      .catch(error => { console.error("[collections] Navigation unavailable", error); return null; }),
    getPublicWebsiteSettings(market.code === "VN" ? "VN" : "INTERNATIONAL"),
  ]);

  let products = catalog;
  if (!["all", "sale"].includes(slug)) {
    const accepted = includedCollectionSlugs(slug, navigation);
    products = products.filter(product => Array.isArray(product.websiteCategorySlugs) &&
      product.websiteCategorySlugs.some(value => accepted.has(value.trim().toLowerCase())));
  }

  const menu = navigation as CollectionNavigation | null;
  const layouts = normalizeCollectionLayouts(menu?.settings?.collectionLayouts);
  const layout = normalizeCollectionLayout(layouts[slug]);
  const english = language === "en";
  const items = menu?.items || [];
  const navLink = items.flatMap(item => [item, ...(item.columns || []).flatMap(column => column.links || [])])
    .find(item => collectionSlugFromLink(item.link || "") === slug);
  const title = (english ? navLink?.labelEn : navLink?.labelVi)
    || (slug === "all" ? (english ? "All products" : "Tất cả sản phẩm") : undefined)
    || (slug === "sale" ? (english ? "Sale" : "Giảm giá") : undefined)
    || slug.replaceAll("-", " ").toUpperCase();
  const heading = <>
    <div className="eyebrow">{english ? "Collection" : "Danh mục"}</div>
    <h1 className={styles.title}>{title}</h1>
  </>;
  const variables = {
    "--collection-columns": layout.desktopColumns,
    "--collection-mobile-columns": layout.mobileColumns,
    "--collection-ratio": layout.ratio.replace(":", "/"),
    "--collection-fit": layout.fit,
    "--collection-banner-height": `${layout.desktopHeight}px`,
    "--collection-banner-mobile-height": `${layout.mobileHeight}px`,
  } as CSSProperties;

  return (
    <main className={styles.page} style={variables}>
      {layout.mediaUrl ? (
        <header className={styles.banner}>
          {layout.mediaType === "video" ? (
            <video className={styles.media} src={layout.mediaUrl} poster={layout.posterUrl || undefined}
              muted playsInline autoPlay={layout.autoPlay} loop={layout.loop} controls
              preload={layout.autoPlay ? "metadata" : "none"} aria-label={title} />
          ) : <img className={styles.media} src={layout.mediaUrl} alt="" fetchPriority="high" />}
          <div className={styles.shade} style={{ opacity: layout.shade / 100 }} />
          <div className={styles.bannerHeading}>{heading}</div>
        </header>
      ) : null}
      <div className={`wrap ${styles.content}`}>
        {layout.mediaUrl ? null : heading}
        <CollectionProducts products={products.map(product=>({...product,name:productNameForLanguage(product,language)}))} market={market.code} english={english} cartEnabled={websiteSettings.cartEnabled} layout={layout} gridClass={`grid ${styles.grid}`} saleOnly={slug==="sale"}/>
      </div>
    </main>
  );
}
