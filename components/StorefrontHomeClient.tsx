"use client";

import Link from "next/link";
import HeroRightPanel from "@/components/HeroRightPanel";
import { normalizeHeroPanel, type HeroPanelConfig, type HeroTypography } from "@/lib/hero-panel";
import ProductSpin360, {hasSpin360, type Spin360} from "@/components/ProductSpin360";
import { useEffect, useState, type CSSProperties } from "react";
import type { HomepageConfig, HomepageItem } from "@/lib/homepage-api";

type HeroVideoFields = { enabled?: boolean;  videoLayout?: "wide" | "portrait1" | "portrait2" | "portrait3"; videoUrls?: string[]; videoMobile?: "first" | "all"; videoGap?: number; videoFit?: "cover" | "contain" };
type HeroVideoItem = HomepageItem & HeroVideoFields;
function heroVideoConfig(item: HomepageItem) {
  const v = item as HeroVideoItem;
  const layout = v.videoLayout === "portrait1" || v.videoLayout === "portrait2" || v.videoLayout === "portrait3" ? v.videoLayout : "wide";
  const count = layout === "portrait3" ? 3 : layout === "portrait2" ? 2 : 1;
  const urls = Array.from({ length: 3 }, (_, i) => typeof v.videoUrls?.[i] === "string" ? v.videoUrls[i] : i === 0 ? item.videoUrl || "" : "");
  return {layout, count, urls, mobile: v.videoMobile === "all" ? "all" : "first", gap: Math.max(0, Math.min(24, Number(v.videoGap) || 0)), fit: v.videoFit === "contain" ? "contain" : "cover"};
}

export type HomeProduct = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  websiteCategorySlugs?: string[];
  publishedAt?: string | null;
  price: number;
  color?: string;
  inStock: boolean;
  spin360?: Spin360 | null;
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value) + "đ";
}



// Decorative Unicode letters are characters, not CSS fonts.
function plainCardText(value: string) {
  return value.replace(/[\u{1D400}-\u{1D7FF}\u2102\u210A-\u2113\u2115\u2119-\u211D\u2124\u2128\u212C-\u212D\u212F-\u2131\u2133-\u2134\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/gu, ch => {
    const normalized = ch.normalize("NFKC");
    return /^[A-Za-z0-9]$/.test(normalized) ? normalized : ch;
  });
}
function cardCaptionHeight(value: unknown): number {
  if (value == null || value === "") return 96;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(48, Math.min(200, Math.round(n))) : 96;
}
function safeCardFont(value: unknown): string {
  // Only a local font name, never CSS declarations, URL or markup.
  const name = String(value ?? "").trim().replace(/^["']|["']$/g, "");
  return /^[A-Za-z][A-Za-z0-9 ._-]{0,59}$/.test(name) ? name : "";
}

function miniCaptionText(item: HomepageItem, key: "titleVi" | "subtitleVi") {
  const style = (item as HomepageItem & {style?: Record<string, any>}).style || {};
  return style.pasteFontMode === "CMS" ? plainCardText(item[key] || "") : item[key] || "";
}
function miniCaptionStyle(item: HomepageItem): CSSProperties {
  const style = (item as HomepageItem & {style?: Record<string, any>}).style || {};
  const height = cardCaptionHeight(style.captionHeightPx);
  return {height, minHeight:height, flexBasis:height,
    textAlign:style.textAlign==="CENTER"?"center":style.textAlign==="RIGHT"?"right":"left"};
}
function miniCaptionLineStyle(item: HomepageItem, key: "titleVi" | "subtitleVi"): CSSProperties {
  const style = (item as HomepageItem & {style?: Record<string, any>}).style || {};
  const title=key==="titleVi";
  const ts=cmsItemTextStyle(item);
  const font=title?ts.titleFont:ts.subtitleFont;
  const source=style.pasteFontMode!=="CMS"?safeCardFont(style.pastedCardFonts?.[key]):"";
  const size=title?style.titleFontSizePx:style.subtitleFontSizePx;
  const n=Number(size);
  return {
    fontFamily:source?`"${source}", ${font}`:font,
    ...(size!=null&&size!==""&&Number.isFinite(n)?{fontSize: `min(${title?Math.max(12,Math.min(120,n)):Math.max(8,Math.min(40,n))}px, var(--mobile-mini-${title?"title":"subtitle"}-limit, ${title?120:40}px))`}:{}),
    ...(title&&style.titleFontWeight!=null&&Number.isFinite(Number(style.titleFontWeight))?{fontWeight:ts.titleFontWeight}:{}),
    ...(title&&style.titleLineHeight!=null&&Number.isFinite(Number(style.titleLineHeight))?{lineHeight:ts.titleLineHeight}:{}),
  };
}

// Use the identical font resolver as the 4 editorial mini-cards, including pasted local font names.
function editorialHeroTypography(item: HomepageItem): HeroTypography {
  const title = miniCaptionLineStyle(item, "titleVi");
  const subtitle = miniCaptionLineStyle(item, "subtitleVi");
  return {
    titleFamily: title.fontFamily || 'Georgia, "Times New Roman", serif',
    titleSize: title.fontSize ?? 20,
    titleWeight: title.fontWeight ?? 300,
    titleLineHeight: title.lineHeight ?? 1.05,
    subtitleFamily: subtitle.fontFamily || "Arial, sans-serif",
    subtitleSize: subtitle.fontSize ?? 10,
  };
}

function cmsItemTextStyle(item: HomepageItem | null | undefined) {
  const style = ((item as any)?.style || {}) as Record<string, any>;

  const font = (value: unknown) =>
    value === "SERIF"
      ? 'Georgia, "Times New Roman", serif'
      : "Arial, sans-serif";

  return {
    positionY:
      style.textPositionY === "TOP" || style.textPositionY === "CENTER"
        ? style.textPositionY
        : "BOTTOM",
    align:
      style.textAlign === "CENTER" || style.textAlign === "RIGHT"
        ? style.textAlign
        : "LEFT",
    subtitleFont: font(style.subtitleFont),
    titleFont: font(style.titleFont),
    bodyFont: font(style.bodyFont),
    subtitleFontSizePx: Math.max(
      8,
      Math.min(40, Number(style.subtitleFontSizePx || 11)),
    ),
    titleFontSizePx: Math.max(
      12,
      Math.min(120, Number(style.titleFontSizePx || 24)),
    ),
    bodyFontSizePx: Math.max(
      10,
      Math.min(60, Number(style.bodyFontSizePx || 15)),
    ),
    titleFontWeight: Math.max(
      100,
      Math.min(900, Number(style.titleFontWeight || 600)),
    ),
    titleLineHeight: Math.max(
      0.8,
      Math.min(2, Number(style.titleLineHeight || 1.08)),
    ),
    textMaxWidthPx: Math.max(
      120,
      Math.min(1400, Number(style.textMaxWidthPx || 500)),
    ),
    textInsetXPx: Math.max(
      0,
      Math.min(240, Number(style.textInsetXPx || 28)),
    ),
    textInsetYPx: Math.max(
      0,
      Math.min(240, Number(style.textInsetYPx || 28)),
    ),
  };
}

function cmsTextContainerStyle(item: HomepageItem | null | undefined) {
  const ts = cmsItemTextStyle(item);

  const result: Record<string, any> = {
    left: `${ts.textInsetXPx}px`,
    right: `${ts.textInsetXPx}px`,
    textAlign: ts.align.toLowerCase(),
    "--mobile-text-margin-top": ts.positionY === "TOP" ? "0px" : "auto",
    "--mobile-text-margin-bottom": ts.positionY === "BOTTOM" ? "0px" : "auto",
  };

  if (ts.positionY === "TOP") {
    result.top = `${ts.textInsetYPx}px`;
    result.bottom = "auto";
    result.transform = "none";
  } else if (ts.positionY === "CENTER") {
    result.top = "50%";
    result.bottom = "auto";
    result.transform = "translateY(-50%)";
  } else {
    result.top = "auto";
    result.bottom = `${ts.textInsetYPx}px`;
    result.transform = "none";
  }

  return result;
}

function cmsTextLineStyle(item: HomepageItem | null | undefined) {
  const ts = cmsItemTextStyle(item);
  const result: Record<string, any> = {
    maxWidth: `${ts.textMaxWidthPx}px`,
  };

  if (ts.align === "CENTER") {
    result.marginLeft = "auto";
    result.marginRight = "auto";
  } else if (ts.align === "RIGHT") {
    result.marginLeft = "auto";
    result.marginRight = 0;
  } else {
    result.marginLeft = 0;
    result.marginRight = "auto";
  }

  return result;
}

function firstImage(item: HomepageItem | null | undefined) {
  return item?.images?.find((image) => String(image?.url || "").trim())?.url || "";
}

function secondImage(item: HomepageItem | null | undefined) {
  const images = item?.images?.filter((image) => String(image?.url || "").trim()) || [];
  return images[1]?.url || images[0]?.url || "";
}

export default function StorefrontHomeClient({
  products,
  homepage,
  navigation,
}: {
  products: HomeProduct[];
  homepage: HomepageConfig | null;
  navigation?: unknown;
}) {
  const [quick, setQuick] = useState<HomeProduct | null>(null);
  const navSettings = (navigation as {settings?: {heroPanel?:unknown;siteBackgroundColor?:string}} | null)?.settings;
  const [heroPreview,setHeroPreview] = useState<{panel:HeroPanelConfig;theme:string}|null>(null);
  useEffect(()=>{
    if(window.parent===window || new URLSearchParams(window.location.search).get("themePreview")!=="1")return;
    const allowed=new Set(["https://operations.the1970.co"]);
    if(["localhost","127.0.0.1"].includes(window.location.hostname))for(const protocol of ["http","https"])for(const host of ["localhost","127.0.0.1"])allowed.add(`${protocol}://${host}:3000`);
    const receive=(event:MessageEvent)=>{if(event.source!==window.parent||!allowed.has(event.origin)||event.data?.type!=="THE1970_THEME_PREVIEW"||!event.data.heroPanel)return;setHeroPreview({panel:normalizeHeroPanel(event.data.heroPanel),theme:event.data.color});};
    window.addEventListener("message",receive);for(const origin of allowed)window.parent.postMessage({type:"THE1970_THEME_PREVIEW_READY"},origin);
    return()=>window.removeEventListener("message",receive);
  },[]);
  const panel=heroPreview?.panel || normalizeHeroPanel(navSettings?.heroPanel);
  const panelTheme=heroPreview?.theme || navSettings?.siteBackgroundColor || "#F4EFE7";

  const [previewHomepage, setPreviewHomepage] =
    useState<HomepageConfig | null>(homepage);

  useEffect(() => {
    const nodes = document.querySelectorAll(".fade-up");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("show");
        });
      },
      { threshold: 0.14 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);


  useEffect(() => {
    setPreviewHomepage(homepage);
  }, [homepage]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const isCmsPreview = params.get("cmsPreview") === "1";
    if (!isCmsPreview) return;

    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || typeof data !== "object") return;

      if (
        data.type === "THE1970_HOMEPAGE_PREVIEW_CONFIG" &&
        data.config
      ) {
        setPreviewHomepage(data.config as HomepageConfig);
      }
    }

    window.addEventListener("message", onMessage);

    window.parent?.postMessage(
      {
        type: "THE1970_HOMEPAGE_PREVIEW_READY",
      },
      "*",
    );

    return () => {
      window.removeEventListener("message", onMessage);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuick(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const effectiveHomepage = previewHomepage || homepage;

  const fullBleedBlock =
    effectiveHomepage?.blocks?.find(
      (block) => block.enabled && block.type === "FULL_BLEED_HERO" && block.items?.some(item => (item as HeroVideoItem).enabled !== false),
    ) || null;

  const fullBleedItem = fullBleedBlock?.items?.find(item => (item as HeroVideoItem).enabled !== false) || null;

  const heroBlock =
    effectiveHomepage?.blocks?.find(
      (block) => block.enabled && block.type === "HERO_SPLIT",
    ) || null;

  // HERO_SPLIT mapping theo đúng editor:
  // 1 = hero lớn trái
  // 2 = intro phải trên
  // 3–6 = các thẻ nhỏ bên phải
  const heroItem = heroBlock?.items?.[0] || null;
  const introItem = heroBlock?.items?.[1] || null;
  const miniItems = (heroBlock?.items || []).slice(2, 6);
  const referenceCard = miniItems.find(item => Boolean(item.titleVi?.trim()));
  const editorialTypography = referenceCard ? editorialHeroTypography(referenceCard) : undefined;

  const cardRowBlock =
    effectiveHomepage?.blocks?.find(
      (block) => block.enabled && block.type === "CARD_ROW",
    ) || null;

  const cardRowItems = cardRowBlock?.items || [];

  const storyWideBlock =
    effectiveHomepage?.blocks?.find(
      (block) => block.enabled && block.type === "STORY_WIDE",
    ) || null;

  const storyWideItem = storyWideBlock?.items?.[0] || null;

  const storySplitBlock =
    effectiveHomepage?.blocks?.find(
      (block) => block.enabled && block.type === "STORY_SPLIT",
    ) || null;

  const storySplitItems = storySplitBlock?.items || [];

  const productGridBlock =
    effectiveHomepage?.blocks?.find(
      (block) =>
        block.enabled &&
        block.type === "PRODUCT_GRID" &&
        block.settings?.kind !== "MIX_SET_BANNER",
    ) || null;

  const productLimit = Math.max(
    1,
    Math.min(24, Number(productGridBlock?.settings?.limit || 8)),
  );

  return (
    <>
      <main>
        {fullBleedItem ? (
          <FullBleedHero
            item={fullBleedItem}
            settings={fullBleedBlock?.settings || {}}
            panel={panel}
            panelTheme={panelTheme}
            editorialTypography={editorialTypography}
            navigation={navigation}
            products={products}
          />
        ) : null}

        {heroBlock ? (
          <section className="the1970-editorial">
            <div className="the1970-editorial-grid">
              {heroItem ? (
                <div className="editorial-hero">
                  <HeroSlider item={heroItem} fallbackImage="" className="editorial-hero-image" />
                  <div className="editorial-hero-overlay" />

                  {(heroItem.subtitleVi ||
                    heroItem.titleVi ||
                    heroItem.bodyVi ||
                    heroItem.ctaVi) ? (
                    <div className="editorial-hero-content" style={cmsTextContainerStyle(heroItem)}>
                      {heroItem.subtitleVi ? (
                        <div
                          className="editorial-kicker"
                          style={{
                            ...cmsTextLineStyle(heroItem),
                            fontFamily: cmsItemTextStyle(heroItem).subtitleFont,
                            fontSize: `min(${cmsItemTextStyle(heroItem).subtitleFontSizePx}px, var(--mobile-cms-subtitle-limit, 40px))`,
                          }}
                        >
                          {heroItem.subtitleVi}
                        </div>
                      ) : null}

                      {heroItem.titleVi ? (
                        <h2
                          style={{
                            ...cmsTextLineStyle(heroItem),
                            fontFamily: cmsItemTextStyle(heroItem).titleFont,
                            fontSize: `min(${cmsItemTextStyle(heroItem).titleFontSizePx}px, var(--mobile-cms-title-limit, 120px))`,
                            fontWeight: cmsItemTextStyle(heroItem).titleFontWeight,
                            lineHeight: cmsItemTextStyle(heroItem).titleLineHeight,
                          }}
                        >
                          {heroItem.titleVi}
                        </h2>
                      ) : null}

                      {heroItem.bodyVi ? (
                        <p
                          style={{
                            ...cmsTextLineStyle(heroItem),
                            fontFamily: cmsItemTextStyle(heroItem).bodyFont,
                            fontSize: `min(${cmsItemTextStyle(heroItem).bodyFontSizePx}px, var(--mobile-cms-body-limit, 60px))`,
                          }}
                        >
                          {heroItem.bodyVi}
                        </p>
                      ) : null}

                      {heroItem.ctaVi ? (
                        <div className="editorial-hero-actions">
                          <Link
                            href={heroItem.link || "/collections/all"}
                            className="btn-light"
                          >
                            {heroItem.ctaVi}
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="editorial-side">
                {introItem ? (
                  <div className="editorial-intro has-bg">
                    {introItem.images?.some((image) =>
                      String(image?.url || "").trim(),
                    ) ? (
                      <HeroSlider
                        item={introItem}
                        fallbackImage=""
                        className="editorial-intro-bg"
                      />
                    ) : null}

                    {introItem.images?.some((image) =>
                      String(image?.url || "").trim(),
                    ) ? (
                      <div className="editorial-intro-overlay" />
                    ) : null}

                    {(introItem.subtitleVi ||
                      introItem.titleVi ||
                      introItem.bodyVi ||
                      introItem.ctaVi) ? (
                      <div className="editorial-intro-inner" style={cmsTextContainerStyle(introItem)}>
                        {introItem.subtitleVi ? (
                          <div
                            className="editorial-side-kicker"
                            style={{
                              ...cmsTextLineStyle(introItem),
                              fontFamily: cmsItemTextStyle(introItem).subtitleFont,
                              fontSize: `min(${cmsItemTextStyle(introItem).subtitleFontSizePx}px, var(--mobile-cms-subtitle-limit, 40px))`,
                            }}
                          >
                            {introItem.subtitleVi}
                          </div>
                        ) : null}

                        {introItem.titleVi ? (
                          <h3
                            style={{
                              ...cmsTextLineStyle(introItem),
                              fontFamily: cmsItemTextStyle(introItem).titleFont,
                              fontSize: `min(${cmsItemTextStyle(introItem).titleFontSizePx}px, var(--mobile-cms-title-limit, 120px))`,
                              fontWeight: cmsItemTextStyle(introItem).titleFontWeight,
                              lineHeight: cmsItemTextStyle(introItem).titleLineHeight,
                            }}
                          >
                            {introItem.titleVi}
                          </h3>
                        ) : null}

                        {introItem.bodyVi ? (
                          <p
                            style={{
                              ...cmsTextLineStyle(introItem),
                              fontFamily: cmsItemTextStyle(introItem).bodyFont,
                              fontSize: `min(${cmsItemTextStyle(introItem).bodyFontSizePx}px, var(--mobile-cms-body-limit, 60px))`,
                            }}
                          >
                            {introItem.bodyVi}
                          </p>
                        ) : null}

                        {introItem.ctaVi ? (
                          <Link
                            href={introItem.link || "/collections/all"}
                            className="the1970-story-btn"
                          >
                            {introItem.ctaVi}
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {miniItems.some(
                  (item) =>
                    firstImage(item) ||
                    item.titleVi ||
                    item.subtitleVi ||
                    item.ctaVi,
                ) ? (
                  <div className="editorial-mini-grid">
                    {miniItems.map((item) => {
                      const hasImage = item.images?.some((image) =>
                        String(image?.url || "").trim(),
                      );

                      if (
                        !hasImage &&
                        !item.titleVi &&
                        !item.subtitleVi &&
                        !item.ctaVi
                      ) {
                        return null;
                      }

                      return (
                        <div
                          className="editorial-mini-card"
                          key={item.id}
                        >
                          {hasImage ? (
                            <HeroSlider
                              item={item}
                              fallbackImage=""
                              className="editorial-mini-thumb"
                            />
                          ) : null}

                          {(item.titleVi || item.subtitleVi) ? (
                            <Link
                              href={item.link || "/collections/all"}
                              className="editorial-mini-content cms-mini-caption"
                              style={miniCaptionStyle(item)}
                            >
                              <div className="cms-mini-caption-text">
                                {item.titleVi ? <h4 style={miniCaptionLineStyle(item,"titleVi")}>{miniCaptionText(item,"titleVi")}</h4> : null}
                                {item.subtitleVi ? <span style={miniCaptionLineStyle(item,"subtitleVi")}>{miniCaptionText(item,"subtitleVi")}</span> : null}
                              </div>
                            </Link>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {cardRowItems.some(
          (item) => firstImage(item) || item.titleVi || item.ctaVi,
        ) ? (
          <section className="the1970-featured-row fade-up">
            <div className="the1970-featured-grid">
              {cardRowItems.map((item) => {
                const main = firstImage(item);
                if (!main && !item.titleVi) return null;

                return (
                  <FeaturedCard
                    key={item.id}
                    href={item.link || "/collections/all"}
                    title={item.titleVi}
                    main={main}
                    hover={secondImage(item)}
                  />
                );
              })}
            </div>
          </section>
        ) : null}

        {storyWideItem &&
        (firstImage(storyWideItem) ||
          storyWideItem.subtitleVi ||
          storyWideItem.titleVi ||
          storyWideItem.bodyVi ||
          storyWideItem.ctaVi) ? (
          <section className="the1970-story-block fade-up">
            <Link
              href={storyWideItem.link || "/collections/all"}
              className="the1970-story-media"
            >
              {firstImage(storyWideItem) ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={firstImage(storyWideItem)}
                    alt={storyWideItem.titleVi || storyWideItem.subtitleVi || ""}
                  />
                  <div className="the1970-story-overlay" />
                </>
              ) : null}

              {(storyWideItem.subtitleVi ||
                storyWideItem.titleVi ||
                storyWideItem.bodyVi ||
                storyWideItem.ctaVi) ? (
                <div className="the1970-story-content">
                  {storyWideItem.subtitleVi ? (
                    <div className="the1970-story-kicker">
                      {storyWideItem.subtitleVi}
                    </div>
                  ) : null}

                  {storyWideItem.titleVi ? (
                    <h2>{storyWideItem.titleVi}</h2>
                  ) : null}

                  {storyWideItem.bodyVi ? (
                    <p>{storyWideItem.bodyVi}</p>
                  ) : null}

                  {storyWideItem.ctaVi ? (
                    <span className="the1970-story-btn">
                      {storyWideItem.ctaVi}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </Link>
          </section>
        ) : null}

        {storySplitItems.some(
          (item) =>
            firstImage(item) ||
            item.subtitleVi ||
            item.titleVi ||
            item.ctaVi,
        ) ? (
          <section className="the1970-story-split fade-up">
            {storySplitItems.map((item) => {
              if (
                !firstImage(item) &&
                !item.subtitleVi &&
                !item.titleVi &&
                !item.ctaVi
              ) {
                return null;
              }

              return (
                <StorySplit
                  key={item.id}
                  href={item.link || "/collections/all"}
                  image={firstImage(item)}
                  kicker={item.subtitleVi}
                  title={item.titleVi}
                  button={item.ctaVi}
                />
              );
            })}
          </section>
        ) : null}

        {productGridBlock ? (
          <section className="the1970-products-section fade-up">
            {(productGridBlock.titleVi ||
              productGridBlock.settings?.viewAllLabelVi) ? (
              <div className="the1970-products-head">
                {productGridBlock.titleVi ? (
                  <div className="the1970-products-title">
                    <span />
                    <h2>{productGridBlock.titleVi}</h2>
                    <span />
                  </div>
                ) : <div />}

                {productGridBlock.settings?.viewAllLabelVi ? (
                  <Link
                    href={
                      productGridBlock.settings?.viewAllLink ||
                      "/collections/all"
                    }
                    className="the1970-products-viewall"
                  >
                    {productGridBlock.settings.viewAllLabelVi}
                  </Link>
                ) : null}
              </div>
            ) : null}

            <div className="the1970-products-grid">
              {products.slice(0, productLimit).map((p) => (
                <article
                  className={`product-card${
                    p.inStock ? "" : " the1970-home-product-disabled"
                  }`}
                  key={p.id}
                >
                  <div className="product-thumb">
                    <Link
                      className="the1970-home-product-link"
                      href={`/products/${p.slug}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="img-main"
                        src={p.imageUrl || "/placeholder.svg"}
                        alt={p.name}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="img-hover"
                        src={p.imageUrl || "/placeholder.svg"}
                        alt=""
                      />
                      <div className="product-badge">
                        {p.inStock ? "New" : "Sold Out"}
                      </div>
                    </Link>

                    <div className={`product-actions${hasSpin360(p.spin360) ? " has-spin360" : ""}`}>
                      <button
                        type="button"
                        className="btn-quickview"
                        onClick={() => setQuick(p)}
                      >
                        Quick View
                      </button>

                      {p.inStock ? (
                        <Link
                          className="btn-buy"
                          href={`/products/${p.slug}`}
                        >
                          Chọn size
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="btn-buy"
                          disabled
                        >
                          Hết hàng
                        </button>
                      )}
                      <ProductSpin360 spin={p.spin360} name={p.name} compact />
                    </div>
                  </div>

                  <Link
                    className="the1970-home-product-link"
                    href={`/products/${p.slug}`}
                  >
                    <div className="product-info">
                      <h3>{p.name}</h3>

                      {p.color || p.category ? (
                        <p>{p.color || p.category}</p>
                      ) : null}

                      <div className="product-bottom">
                        <span className="product-price">
                          {formatPrice(p.price)}
                        </span>
                        <span className="product-more">View</span>
                      </div>

                      <div className="the1970-home-product-stock">
                        {p.inStock ? "Còn hàng" : "Hết hàng"}
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <div className={`quickview-modal${quick ? " open" : ""}`} aria-hidden={!quick}>
        <button className="quickview-backdrop" type="button" aria-label="Đóng" onClick={() => setQuick(null)} />
        {quick ? (
          <div className="quickview-panel">
            <button className="quickview-close" type="button" onClick={() => setQuick(null)}>×</button>
            <div className="quickview-grid">
              <div className="quickview-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={quick.imageUrl || "/placeholder.svg"} alt={quick.name} />
              </div>
              <div className="quickview-info">
                <div className="quickview-kicker">THE 1970</div>
                <h2>{quick.name}</h2>
                <div className="quickview-color">{quick.color || quick.category || ""}</div>
                <div className="quickview-price">{formatPrice(quick.price)}</div>
                <p className="quickview-desc">{quick.description || ""}</p>
                <div className="quickview-actions">
                  {quick.inStock ? (
                    <Link className="quickview-addcart" href={`/products/${quick.slug}`}>
                      Chọn màu / size
                    </Link>
                  ) : (
                    <button className="quickview-addcart" type="button" disabled>
                      Hết hàng
                    </button>
                  )}
                  <Link className="quickview-link" href={`/products/${quick.slug}`}>Xem chi tiết</Link>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

    </>
  );
}


function FullBleedHero({
  item,
  settings,
  panel, panelTheme, navigation, products, editorialTypography,
}: {
  item: HomepageItem;
  settings: Record<string, any>;
  panel: HeroPanelConfig; panelTheme:string; navigation:unknown; products:HomeProduct[]; editorialTypography?:HeroTypography;
}) {
  const heightVh = Math.max(45, Math.min(100, Number(settings?.heightVh || 82)));
  const overlayOpacity = Math.max(
    0,
    Math.min(0.7, Number(settings?.overlayOpacity ?? 0.24)),
  );
  const align =
    settings?.contentAlign === "CENTER"
      ? "CENTER"
      : settings?.contentAlign === "RIGHT"
        ? "RIGHT"
        : "LEFT";

  const hasPanel=panel.enabled && panel.blocks.some(b=>b.enabled);
  return (
    <section
      className={`cms-fullbleed-hero align-${align.toLowerCase()}${hasPanel ? " hero-with-panel" : ""}${hasPanel && panel.mobileEnabled ? " hero-panel-mobile" : ""}`}
      style={{
        minHeight: `${heightVh}vh`,
        ["--fullbleed-overlay" as any]: overlayOpacity,
        ["--hero-panel-width" as any]: `${panel.width}%`,
        ["--hero-panel-inset" as any]: `${panel.inset}px`,
      }}
    >
      <div className="cms-fullbleed-media">
        {item.mediaType === "video" ? (
          heroVideoConfig(item).urls.slice(0,heroVideoConfig(item).count).some(Boolean) ? <HeroVideoMedia item={item}/> : <div style={{width:"100%",height:"100%",background:"#111"}}/>
        ) : (
          <HeroSlider
            item={item}
            fallbackImage=""
            className="cms-fullbleed-slider"
          />
        )}
      </div>

      <div className="cms-fullbleed-overlay" />

      <div className="cms-fullbleed-content">
        {item.subtitleVi ? (
          <div className="cms-fullbleed-kicker">{item.subtitleVi}</div>
        ) : null}

        {item.titleVi ? <h1>{item.titleVi}</h1> : null}
        {item.bodyVi ? <p>{item.bodyVi}</p> : null}

        {item.ctaVi ? (
          <Link
            href={item.link || "/collections/all"}
            className="cms-fullbleed-cta"
          >
            {item.ctaVi}
          </Link>
        ) : null}
      </div>
      {hasPanel && <HeroRightPanel config={panel} theme={panelTheme} products={products} navigation={navigation} editorialTypography={editorialTypography} />}
    </section>
  );
}


type SlidePlayback = "AUTO" | "MANUAL" | "OFF";
type SlideItem = HomepageItem & { slidePlayback?: SlidePlayback };

function slidePlaybackOf(item: HomepageItem | null | undefined): SlidePlayback {
  const mode = (item as SlideItem | null | undefined)?.slidePlayback;
  return mode === "MANUAL" || mode === "OFF" ? mode : "AUTO";
}

function slideDelayMs(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.max(1500, Math.min(60000, Math.round(n))) : 5000;
}

function HeroSlider({
  item,
  fallbackImage,
  className = "",
}: {
  item: HomepageItem | null;
  fallbackImage: string;
  className?: string;
}) {
  const images =
    item?.images?.filter((image) => String(image?.url || "").trim()) || [];
  const playback = slidePlaybackOf(item);
  const allSlides = images.length
    ? images
    : fallbackImage
      ? [{ id: "fallback", url: fallbackImage, altVi: "The 1970 Hero" }]
      : [];
  const slides = playback === "OFF" ? allSlides.slice(0, 1) : allSlides;
  const sliderEnabled = slides.length > 1;
  const autoEnabled = sliderEnabled && playback === "AUTO";
  const delay = slideDelayMs(item?.autoplayMs);
  const [index, setIndex] = useState(0);
  const [manualRevision, setManualRevision] = useState(0);
  const activeIndex = index < slides.length ? index : 0;
  const slidesKey = slides.map(image => image.id + ":" + image.url).join("|");

  useEffect(() => {
    setIndex(0);
  }, [item?.id, slidesKey]);

  useEffect(() => {
    if (!autoEnabled) return;
    const timer = window.setTimeout(() => {
      setIndex(current => (current + 1) % slides.length);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [autoEnabled, slides.length, delay, index, manualRevision, item?.id, slidesKey]);

  function nextSlide() {
    if (!sliderEnabled) return;
    setIndex(current => (current + 1) % slides.length);
    setManualRevision(current => current + 1);
  }

  return (
    <div
      className={`cms-media-slider ${className} ${
        sliderEnabled ? "is-clickable" : ""
      }`.trim()}
      onClick={nextSlide}
      role={sliderEnabled ? "button" : undefined}
      tabIndex={sliderEnabled ? 0 : undefined}
      aria-label={
        sliderEnabled
          ? `Ảnh ${activeIndex + 1}/${slides.length}. Bấm để xem ảnh tiếp theo.`
          : undefined
      }
      onKeyDown={(event) => {
        if (!sliderEnabled || event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          nextSlide();
        }
      }}
    >
      {slides.map((image, imageIndex) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image.id || image.url}
          src={image.url}
          alt={image.altVi || item?.titleVi || ""}
          className={imageIndex === activeIndex ? "is-active" : ""}
        />
      ))}

      {sliderEnabled ? (
        <div className="cms-slider-dots" aria-label="Chọn ảnh">
          {slides.map((image, imageIndex) => (
            <button
              key={image.id || image.url}
              type="button"
              className={imageIndex === activeIndex ? "is-active" : ""}
              aria-label={`Ảnh ${imageIndex + 1}`}
              aria-current={imageIndex === activeIndex ? "true" : undefined}
              onClick={(event) => {
                event.stopPropagation();
                setIndex(imageIndex);
                setManualRevision(current => current + 1);
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FeaturedCard({
  href,
  title,
  main,
  hover,
}: {
  href: string;
  title: string;
  main: string;
  hover: string;
}) {
  return (
    <Link href={href} className="the1970-featured-card">
      {title ? (
        <div className="the1970-featured-head">
          <span />
          <h3>{title}</h3>
        </div>
      ) : null}

      {main ? (
        <div className={`the1970-featured-image${hover && hover !== main ? " swap-hover" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="img-main" src={main} alt={title || ""} />

          {hover && hover !== main ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="img-hover" src={hover} alt="" />
          ) : null}
        </div>
      ) : null}
    </Link>
  );
}

function StorySplit({
  href,
  image,
  kicker,
  title,
  button,
}: {
  href: string;
  image: string;
  kicker: string;
  title: string;
  button: string;
}) {
  return (
    <Link href={href} className="the1970-story-media split">
      {image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={title || kicker || ""} />
          <div className="the1970-story-overlay" />
        </>
      ) : null}

      {(kicker || title || button) ? (
        <div className="the1970-story-content">
          {kicker ? (
            <div className="the1970-story-kicker">{kicker}</div>
          ) : null}

          {title ? <h2>{title}</h2> : null}

          {button ? (
            <span className="the1970-story-btn">{button}</span>
          ) : null}
        </div>
      ) : null}
    </Link>
  );
}

function HeroVideoMedia({item}:{item:HomepageItem}) {
  const c=heroVideoConfig(item);
  const urls=c.urls.slice(0,c.count).filter(Boolean);
  return <div className={`hero-video-grid ${c.mobile==='first'?'hero-video-first-mobile':''}`} style={{display:'grid',gridTemplateColumns:`repeat(${urls.length},minmax(0,1fr))`,gap:c.gap,width:'100%',height:'100%',background:'#111'}}>
    <style>{`@media(max-width:767px){.hero-video-grid.hero-video-first-mobile{grid-template-columns:minmax(0,1fr)!important}.hero-video-grid.hero-video-first-mobile>div:not(:first-of-type){display:none}}`}</style>
    {urls.map((url,i)=><HeroVideoTile key={`${i}:${url}`} url={url} fit={c.fit as 'cover'|'contain'} fallback=''/>)}
  </div>;
}
function HeroVideoTile({url,fit,fallback}:{url:string;fit:'cover'|'contain';fallback:string}) {
  const [failed,setFailed]=useState(false);
  return <div style={{minWidth:0,minHeight:0,overflow:'hidden',position:'relative'}}>
    {failed ? (fallback?<img src={fallback} alt="" style={{width:'100%',height:'100%',objectFit:fit}}/>:null) : <video src={url} poster={fallback||undefined} autoPlay muted loop playsInline preload="metadata" onError={()=>setFailed(true)} style={{display:'block',width:'100%',height:'100%',objectFit:fit,position:'absolute',inset:0}}/>}
  </div>;
}
