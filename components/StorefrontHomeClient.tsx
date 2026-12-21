"use client";

import {CampaignPage,CampaignText,CampaignMarquee} from "./CampaignModules";
import {fontFamily} from "@/lib/font-library";
import Link from "next/link";
import "./homepage-blocks.css";
import "./homepage-typography.css";
import "./homepage-sizing.css";
import "./homepage-flex-layout.css";
import "./homepage-flex-placement.css";
import "./hero-video-mobile.css";
import { homepageEnglish } from "@/lib/homepage-language";
import type { StorefrontLanguage } from "@/lib/storefront-language";
import SocialFeed from "./SocialFeed";
import "./social-hero-block.css";
import HeroRightPanel from "@/components/HeroRightPanel";
import { normalizeHeroPanel, type HeroPanelConfig, type HeroTypography } from "@/lib/hero-panel";
import type {Spin360} from "@/components/ProductSpin360";
import ProductCard from "@/components/ProductCard";
import type {StorefrontProduct,MarketCode} from "@/types/storefront";
import {normalizeCollectionLayout} from "@/lib/collection-layout";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HomepageConfig, HomepageItem } from "@/lib/homepage-api";

type HeroVideoFields = { enabled?: boolean;  videoLayout?: "wide" | "portrait1" | "portrait2" | "portrait3"; videoUrls?: string[]; videoMobile?: "first" | "all"; videoGap?: number; videoFit?: "cover" | "contain"; videoGroupWidth?: number; videoAlign?: "left" | "center" | "right"; videoSizing?: "natural" | "equal"; videoBackground?: "theme" | "transparent" | "custom"; videoBackgroundColor?: string; videoSoundDefault?: boolean; videoSoundControl?: boolean; videoAudioIndex?: number; videoVolume?: number; videoShowMute?: boolean; videoShowPause?: boolean; videoSoundOnce?: boolean; videoPauseOffscreen?: boolean; videoClickReplay?: boolean };
type HeroVideoItem = HomepageItem & HeroVideoFields;
function heroVideoConfig(item: HomepageItem) {
  const v = item as HeroVideoItem;
  const layout = v.videoLayout === "portrait1" || v.videoLayout === "portrait2" || v.videoLayout === "portrait3" ? v.videoLayout : "wide";
  const count = layout === "portrait3" ? 3 : layout === "portrait2" ? 2 : 1;
  const urls = Array.from({ length: 3 }, (_, i) => typeof v.videoUrls?.[i] === "string" ? v.videoUrls[i] : i === 0 ? item.videoUrl || "" : "");
  return {layout, count, urls, mobile: v.videoMobile === "all" ? "all" : "first", gap: Math.max(0, Math.min(24, Number(v.videoGap) || 0)), fit: v.videoFit === "contain" ? ("contain" as const) : ("cover" as const),
    width: Math.max(25,Math.min(100,Number(v.videoGroupWidth)||100)),
    align: v.videoAlign === "left" || v.videoAlign === "right" ? v.videoAlign : "center",
    sizing: v.videoSizing === "equal" ? "equal" : v.videoSizing === "natural" || v.videoFit === "contain" || layout === "portrait1" ? "natural" : "equal",
    background: v.videoBackground === "custom" || v.videoBackground === "transparent" ? v.videoBackground : "theme",
    backgroundColor: /^#[0-9a-f]{6}$/i.test(v.videoBackgroundColor||"") ? v.videoBackgroundColor! : "#111111",
    soundDefault: v.videoSoundDefault === true, soundControl: v.videoSoundControl !== false,
    showMute: v.videoShowMute !== false, showPause: v.videoShowPause !== false, soundOnce: v.videoSoundOnce !== false, pauseOffscreen: v.videoPauseOffscreen !== false, clickReplay: v.videoClickReplay !== false,
    audioIndex: Math.max(0,Math.min(2,Math.round(Number(v.videoAudioIndex)||0))),
    volume: typeof v.videoVolume === "number" && Number.isFinite(v.videoVolume) ? Math.max(1,Math.min(100,v.videoVolume)) : 100};
}

export type HomeProduct = StorefrontProduct & {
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
    ...copyStyle(item,title?"title":"subtitle"),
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

  const font = (value: unknown) => homeFont(value) || "Arial, sans-serif";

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
      Math.min(240, Number(style.textInsetXPx ?? 28)),
    ),
    textInsetYPx: Math.max(
      0,
      Math.min(240, Number(style.textInsetYPx ?? 28)),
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

type HomeBlockSettings = HomepageConfig["blocks"][number]["settings"];

function homeNumber(value: unknown, fallback: number, min: number, max: number) {
  const parsed=typeof value==="number" || (typeof value==="string" && value.trim()) ? Number(value) : NaN;
  return Number.isFinite(parsed) ? Math.max(min,Math.min(max,parsed)) : fallback;
}

function isVisibleHomeItem(item: HomepageItem) {
  return (item as HeroVideoItem).enabled!==false;
}

function homeBlockMargin(settings: HomeBlockSettings): CSSProperties {
  return {
    marginTop:homeNumber(settings?.marginTopPx,0,0,240),
    marginRight:homeNumber(settings?.marginRightPx,0,0,240),
    marginBottom:homeNumber(settings?.marginBottomPx,0,0,240),
    marginLeft:homeNumber(settings?.marginLeftPx,0,0,240),
  };
}

function homeBlockBox(settings: HomeBlockSettings): CSSProperties {
  const maxWidth=homeNumber(settings?.maxWidthPx,0,0,2400);
  const borderWidth=homeNumber(settings?.borderWidthPx,0,0,12);
  const radius=homeNumber(settings?.radiusPct,0,0,50);
  const align=settings?.containerAlign;
  const shadow=settings?.shadow;
  const safeColor=(value:unknown)=>typeof value==="string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim()) ? value.trim() : undefined;
  return {
    maxWidth:maxWidth || undefined,
    marginLeft:maxWidth && align!=="LEFT"?"auto":undefined,
    marginRight:maxWidth && align!=="RIGHT"?"auto":undefined,
    paddingTop:homeNumber(settings?.paddingTopPx,0,0,240),
    paddingRight:homeNumber(settings?.paddingRightPx,0,0,240),
    paddingBottom:homeNumber(settings?.paddingBottomPx,0,0,240),
    paddingLeft:homeNumber(settings?.paddingLeftPx,0,0,240),
    opacity:settings?.opacityPct===undefined ? undefined : homeNumber(settings.opacityPct,100,0,100)/100,
    backgroundColor:safeColor(settings?.backgroundColor),
    borderRadius:radius?`${radius}%`:undefined,
    border:borderWidth?`${borderWidth}px solid ${safeColor(settings?.borderColor)||"#d9d2c8"}`:undefined,
    boxShadow:shadow==="SOFT"?"0 4px 12px #0002":shadow==="MEDIUM"?"0 8px 22px #0003":shadow==="STRONG"?"0 12px 32px #0005":undefined,
    overflow:settings?.overflow==="VISIBLE"?"visible":settings?.overflow==="CLIP"||radius?"clip":undefined,
  };
}

// Block dimensions are independent of individual card styles. Zero height keeps
// the original responsive layout; mobile is independent of desktop.
function homeBlockDimensions(settings: HomeBlockSettings): CSSProperties {
  const desktopWidth=homeNumber(settings?.blockWidthPct,100,20,100);
  const mobileWidth=homeNumber(settings?.blockMobileWidthPct,100,20,100);
  const desktopHeight=homeNumber(settings?.blockHeightPx,0,0,1600);
  const mobileHeight=homeNumber(settings?.blockMobileHeightPx,0,0,1200);
  const maxWidth=homeNumber(settings?.maxWidthPx,0,0,2400);
  const align=settings?.containerAlign;
  const box=homeBlockBox(settings);
  return {
    ...box,
    marginLeft:align==="LEFT"?0:"auto",
    marginRight:align==="RIGHT"?0:"auto",
    maxWidth:maxWidth||"100%",
    backgroundColor:settings?.blockBackgroundMode==="SITE"?"transparent":box.backgroundColor,
    "--home-block-width-desktop":`${desktopWidth}%`,
    "--home-block-width-mobile":`${mobileWidth}%`,
    "--home-block-height-desktop":desktopHeight?`${Math.max(120,desktopHeight)}px`:undefined,
    "--home-block-height-mobile":mobileHeight?`${Math.max(120,mobileHeight)}px`:undefined,
  } as CSSProperties;
}

function homeItemPresentation(item: HomepageItem | null) {
  const settings = (item as (HomepageItem & {style?:HomeBlockSettings}) | null)?.style;
  if (!settings || typeof settings !== "object") return {className:"",style:undefined};
  const box=homeBlockBox(settings);
  const positions={TOP:"top",BOTTOM:"bottom",LEFT:"left",RIGHT:"right",CENTER:"center"} as const;
  const position=Object.prototype.hasOwnProperty.call(positions,settings.imagePosition)
    ? positions[settings.imagePosition as keyof typeof positions] : "center";
  const animation=settings.enterAnimation;
  const reveal=animation==="FADE"?"cms-reveal cms-anim-fade":animation==="FADE_UP"?"cms-reveal cms-anim-fade-up":animation==="ZOOM_IN"?"cms-reveal cms-anim-zoom-in":"";
  const hover=settings.hoverEffect;
  const hoverClass=hover==="LIFT"?"cms-hover-lift":hover==="ZOOM"?"cms-hover-zoom":hover==="BRIGHTEN"?"cms-hover-brighten":"";
  return {
    className:`homepage-styled-card cms-styled-item ${reveal} ${hoverClass} ${textHoverClass(settings)}`,
    style:{
      ...box,...homeBlockMargin(settings),...cardTextVariables(settings),
      opacity:reveal?undefined:box.opacity,
      "--home-item-opacity":box.opacity??1,
      "--cms-image-fit":settings.imageFit==="CONTAIN"?"contain":settings.imageFit==="COVER"?"cover":undefined,
      "--cms-image-position":position,
      "--home-card-pad-top":`${box.paddingTop??0}px`,
      "--home-card-pad-right":`${box.paddingRight??0}px`,
      "--home-card-pad-bottom":`${box.paddingBottom??0}px`,
      "--home-card-pad-left":`${box.paddingLeft??0}px`,
    } as CSSProperties,
  };
}

function homeSplitStyle(settings: HomeBlockSettings): CSSProperties {
  const left=homeNumber(settings?.leftColumnPct,57,35,75);
  return {
    "--home-hero-left":`${left}fr`,
    "--home-hero-right":`${100-left}fr`,
    "--home-hero-column-gap":`${homeNumber(settings?.columnGapPx,0,0,120)}px`,
    "--home-hero-card-gap":`${homeNumber(settings?.cardGapPx,0,0,80)}px`,
    "--home-hero-intro-height":`${homeNumber(settings?.introHeightPct,22,10,55)}%`,
  } as CSSProperties;
}

export default function StorefrontHomeClient({
  products,
  homepage,
  navigation,
  landing=false,
  language="vi",
  market="VN", cartEnabled=false,
}: {
  market?:MarketCode; cartEnabled?:boolean;
  language?: StorefrontLanguage;
  products: HomeProduct[];
  homepage: HomepageConfig | null;
  navigation?: unknown;
  landing?:boolean;
}) {
  const t=(vi:string,en:string)=>language==="en"?en:vi;
  const cardLayout=normalizeCollectionLayout((navigation as any)?.settings?.collectionLayouts?.all);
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
    const nodes = document.querySelectorAll(".fade-up, .homepage-block-content.cms-reveal, .homepage-styled-card.cms-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("show");
        });
      },
      { threshold: 0.01 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [previewHomepage, homepage]);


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
      if (event.source!==window.parent || !["https://operations.the1970.co", ...(location.hostname==="localhost"||location.hostname==="127.0.0.1"?["http://localhost:3000","http://127.0.0.1:3000"]:[]), ...(process.env.NEXT_PUBLIC_CMS_PREVIEW_ORIGINS||"").split(",").map(v=>v.trim()).filter(Boolean)].includes(event.origin) || !data || typeof data !== "object") return;

      if (
        data.type === "THE1970_HOMEPAGE_PREVIEW_CONFIG" &&
        data.config
      ) {
        setPreviewHomepage(data.config as HomepageConfig);
        window.parent.postMessage({type:"THE1970_HOMEPAGE_PREVIEW_APPLIED"},event.origin);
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

  const currentHomepage = previewHomepage || homepage;
  // Select display text at render time so CMS edits and language toggles use the same content.
  const effectiveHomepage: HomepageConfig | null = language==="en" && currentHomepage ? {
    ...currentHomepage,
    blocks: currentHomepage.blocks.map(block=>({
      ...block,
      titleVi:homepageEnglish(block.titleVi||"",block.titleEn),
      settings:{...block.settings,viewAllLabelVi:homepageEnglish(
        typeof block.settings?.viewAllLabelVi==="string"?block.settings.viewAllLabelVi:"",
        block.settings?.viewAllLabelEn
      )},
      items:(block.items??[]).map(item=>({
        ...item,
        titleVi:homepageEnglish(item.titleVi||"",item.titleEn),
        subtitleVi:homepageEnglish(item.subtitleVi||"",item.subtitleEn),
        bodyVi:homepageEnglish(item.bodyVi||"",item.bodyEn),
        ctaVi:homepageEnglish(item.ctaVi||"",item.ctaEn),
        images:item.images?.map(image=>({...image,altVi:homepageEnglish(image.altVi||"","altEn" in image?image.altEn:undefined)}))??[],
      })),
    })),
  } : currentHomepage;

  const visibleBlocks=(effectiveHomepage?.blocks??[]).filter(block=>block.enabled!==false);
  const panelBlock=!landing&&visibleBlocks.find(block=>block.type==="FULL_BLEED_HERO" && block.items?.some(isVisibleHomeItem));
  const referenceCard=visibleBlocks.find(block=>block.type==="HERO_SPLIT")?.items?.slice(2,6).find(item=>isVisibleHomeItem(item)&&Boolean(item.titleVi?.trim()));
  const editorialTypography=referenceCard ? editorialHeroTypography(referenceCard) : undefined;

  function socialFor(settings:HomeBlockSettings){const s=(settings||{}) as Record<string,any>;return <SocialFeed compact height={homeNumber(s.socialFeedHeight,750,300,1200)} showContent={s.socialFeedContent!==false} showDate={false} titleFont={String(s.socialFeedTitleFont||"")} bodyFont={String(s.socialFeedBodyFont||"")} titleSize={homeNumber(s.socialFeedTitleSize,14,10,28)} bodySize={homeNumber(s.socialFeedBodySize,13,10,28)} mobileWidth={homeNumber(s.socialFeedMobileWidth,94,60,100)} mobileHeight={homeNumber(s.socialFeedMobileHeight,400,200,800)} mobilePostLimit={homeNumber(s.socialFeedMobilePostLimit,3,1,10)} showShop={market==="VN"&&s.socialFeedShop!==false}/>;}
  function renderBlock(block: HomepageConfig["blocks"][number]) {
    const blockItems=block.items??[];
    if(block.type==="PRODUCT_GRID"&&block.settings?.productMarquee)return <CampaignMarquee products={products} settings={block.settings} english={language==="en"} market={market}/>;
    if(block.settings?.textOnly===true&&block.type!=="PRODUCT_GRID"&&!blockItems.some(item=>item.images?.some(image=>Boolean(image.url))||Boolean(item.videoUrl)||heroVideoConfig(item).urls.some(Boolean)))return <CampaignText settings={block.settings} english={language==="en"}/>;
    if(block.settings?.flexLayout===true&&block.type!=="PRODUCT_GRID")return <FlexibleMediaGrid block={block} language={language} theme={panelTheme}/>;
    switch(block.type){
      case "FULL_BLEED_HERO": {
        const available=blockItems.filter(item=>isVisibleHomeItem(item)&&(item.images?.some(image=>Boolean(image.url))||Boolean(item.videoUrl)||heroVideoConfig(item).urls.some(Boolean)));
        const heroItems=landing?available:available.slice(0,1);
        return heroItems.length ? (<> {heroItems.map(fullBleedItem=>( 
          <FullBleedHero
            key={fullBleedItem.id}
            item={fullBleedItem}
            settings={block.settings || {}}
            panel={block===panelBlock && !(block.settings as Record<string,any>)?.socialFeedEnabled ? panel : {...panel,enabled:false}}
            panelTheme={panelTheme}
            language={language}
            editorialTypography={editorialTypography}
            navigation={navigation}
            products={products}
          />
        ))}</>) : null;
      }
      case "HERO_SPLIT": {
        const heroItem=blockItems[0] && isVisibleHomeItem(blockItems[0]) ? blockItems[0] : null;
        const introItem=blockItems[1] && isVisibleHomeItem(blockItems[1]) ? blockItems[1] : null;
        const miniItems=blockItems.slice(2,6).filter(isVisibleHomeItem);
        const social=(block.settings as Record<string,any>)?.socialFeedEnabled===true;
        const heroPresentation=homeItemPresentation(heroItem);
        const introPresentation=homeItemPresentation(introItem);
        return heroItem || introItem || miniItems.length ? (
          <section className="the1970-editorial">
            <div className="the1970-editorial-grid" data-single-column={(!heroItem || (!social&&!introItem&&!miniItems.length))?"true":undefined} style={social?{...homeSplitStyle(block.settings),"--home-hero-left":`${100-homeNumber((block.settings as Record<string,any>).socialFeedWidth,25,20,50)}fr`,"--home-hero-right":`${homeNumber((block.settings as Record<string,any>).socialFeedWidth,25,20,50)}fr`} as CSSProperties:homeSplitStyle(block.settings)}>
              {heroItem ? (
                <div className={`editorial-hero ${heroPresentation.className}`} style={heroPresentation.style}>
                  <HeroSlider item={heroItem} fallbackImage="" className="editorial-hero-image" />
                  <div className="editorial-hero-overlay" />

                  {(heroItem.subtitleVi ||
                    heroItem.titleVi ||
                    heroItem.bodyVi ||
                    heroItem.ctaVi) ? (
                    <div className="editorial-hero-content" style={cmsTextContainerStyle(heroItem)}>
                      {heroItem.subtitleVi ? (
                        <div
                          className="editorial-kicker cms-copy-subtitle"
                          style={{
                            ...cmsTextLineStyle(heroItem),
                            ...copyStyle(heroItem,"subtitle"),
                            fontFamily: cmsItemTextStyle(heroItem).subtitleFont,
                            fontSize: `min(${cmsItemTextStyle(heroItem).subtitleFontSizePx}px, var(--mobile-cms-subtitle-limit, 40px))`,
                          }}
                        >
                          {heroItem.subtitleVi}
                        </div>
                      ) : null}

                      {heroItem.titleVi ? (
                        <h2 className="cms-copy-title" style={{
                            ...cmsTextLineStyle(heroItem),
                            ...copyStyle(heroItem,"title"),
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
                        <p className="cms-copy-body" style={{
                            ...cmsTextLineStyle(heroItem),
                            ...copyStyle(heroItem,"body"),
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
                            className="btn-light cms-copy-cta" style={copyStyle(heroItem,"cta")}
                          >
                            {heroItem.ctaVi}
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {social ? <div style={{minWidth:0}}>{socialFor(block.settings)}</div> : (introItem || miniItems.length>0) && <div className="editorial-side">
                {introItem ? (
                  <div className={`editorial-intro has-bg ${introPresentation.className}`} style={introPresentation.style}>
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
                            className="editorial-side-kicker cms-copy-subtitle"
                            style={{
                              ...cmsTextLineStyle(introItem),
                              ...copyStyle(introItem,"subtitle"),
                            fontFamily: cmsItemTextStyle(introItem).subtitleFont,
                              fontSize: `min(${cmsItemTextStyle(introItem).subtitleFontSizePx}px, var(--mobile-cms-subtitle-limit, 40px))`,
                            }}
                          >
                            {introItem.subtitleVi}
                          </div>
                        ) : null}

                        {introItem.titleVi ? (
                          <h3 className="cms-copy-title" style={{
                              ...cmsTextLineStyle(introItem),
                              ...copyStyle(introItem,"title"),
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
                          <p className="cms-copy-body" style={{
                              ...cmsTextLineStyle(introItem),
                              ...copyStyle(introItem,"body"),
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
                            className="the1970-story-btn cms-copy-cta" style={copyStyle(introItem,"cta")}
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
                          className={`editorial-mini-card ${homeItemPresentation(item).className}`}
                          style={homeItemPresentation(item).style}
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
                                {item.titleVi ? <h4 className="cms-copy-title" style={miniCaptionLineStyle(item,"titleVi")}>{miniCaptionText(item,"titleVi")}</h4> : null}
                                {item.subtitleVi ? <span className="cms-copy-subtitle" style={miniCaptionLineStyle(item,"subtitleVi")}>{miniCaptionText(item,"subtitleVi")}</span> : null}
                              </div>
                            </Link>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>}
            </div>
          </section>
        ) : null;
      }
      case "CARD_ROW": {
        const cardRowItems=blockItems.filter(isVisibleHomeItem);
        return cardRowItems.some(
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
                    item={item}
                    href={item.link || "/collections/all"}
                    title={item.titleVi}
                    main={main}
                    hover={secondImage(item)}
                  />
                );
              })}
            </div>
          </section>
        ) : null;
      }
      case "STORY_WIDE": {
        const storyWideItem=blockItems.find(isVisibleHomeItem);
        return storyWideItem &&
        (firstImage(storyWideItem) ||
          storyWideItem.subtitleVi ||
          storyWideItem.titleVi ||
          storyWideItem.bodyVi ||
          storyWideItem.ctaVi) ? (
          <section className="the1970-story-block fade-up">
            <Link
              href={storyWideItem.link || "/collections/all"}
              className={`the1970-story-media ${homeItemPresentation(storyWideItem).className}`}
              style={homeItemPresentation(storyWideItem).style}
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
                <div className="the1970-story-content" style={storyWideItem.style?.textPositionY||storyWideItem.style?.textAlign?cmsTextContainerStyle(storyWideItem):undefined}>
                  {storyWideItem.subtitleVi ? (
                    <div className="the1970-story-kicker cms-copy-subtitle" style={copyStyle(storyWideItem,"subtitle")}>
                      {storyWideItem.subtitleVi}
                    </div>
                  ) : null}

                  {storyWideItem.titleVi ? (
                    <h2 className="cms-copy-title" style={copyStyle(storyWideItem,"title")}>{storyWideItem.titleVi}</h2>
                  ) : null}

                  {storyWideItem.bodyVi ? (
                    <p className="cms-copy-body" style={copyStyle(storyWideItem,"body")}>{storyWideItem.bodyVi}</p>
                  ) : null}

                  {storyWideItem.ctaVi ? (
                    <span className="the1970-story-btn cms-copy-cta" style={copyStyle(storyWideItem,"cta")}>
                      {storyWideItem.ctaVi}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </Link>
          </section>
        ) : null;
      }
      case "STORY_SPLIT": {
        const storySplitItems=blockItems.filter(isVisibleHomeItem);
        return storySplitItems.some(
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
                  item={item}
                  href={item.link || "/collections/all"}
                  image={firstImage(item)}
                  kicker={item.subtitleVi}
                  title={item.titleVi}
                  button={item.ctaVi}
                />
              );
            })}
          </section>
        ) : null;
      }
      case "PRODUCT_GRID": {
        const productLimit=homeNumber(block.settings?.limit,8,1,24);
        return block.settings?.kind!=="MIX_SET_BANNER" ? (
          <section className="the1970-products-section fade-up">
            {(block.titleVi ||
              block.settings?.viewAllLabelVi) ? (
              <div className="the1970-products-head">
                {block.titleVi && !(block.settings?.heading?.enabled===true && (block.settings.heading.titleVi||block.settings.heading.titleEn||block.settings.heading.subtitleVi||block.settings.heading.subtitleEn)) ? (
                  <div className="the1970-products-title">
                    <span />
                    <h2>{block.titleVi}</h2>
                    <span />
                  </div>
                ) : <div />}

                {block.settings?.viewAllLabelVi ? (
                  <Link
                    href={
                      block.settings?.viewAllLink ||
                      "/collections/all"
                    }
                    className="the1970-products-viewall"
                  >
                    {block.settings.viewAllLabelVi}
                  </Link>
                ) : null}
              </div>
            ) : null}

            <div className="the1970-products-grid">
              {Array.from(new Map(products.filter(p=>!block.settings?.onlyFeatured||p.featured).map(p=>[p.productId||p.id,p])).values()).slice(0,productLimit).map(p=><ProductCard key={p.productId||p.id} p={p} siblings={products.filter(x=>(x.productId||x.id)===(p.productId||p.id))} market={market} english={language==="en"} layout={cardLayout} cartEnabled={cartEnabled}/>)}
            </div>
          </section>
        ) : null;
      }
      default: return null;
    }
  }

  return (
    <>
      <main className="homepage-block-stack">
        <CampaignPage blocks={visibleBlocks} config={effectiveHomepage?.campaign||{}} english={language==="en"} render={block=>{
          const baseContent=renderBlock(block);
          const socialSettings=(block.settings||{}) as Record<string,any>;
          const attachSocial=socialSettings.socialFeedEnabled===true&&(block.type==="FULL_BLEED_HERO"||(block.type==="HERO_SPLIT"&&socialSettings.flexLayout===true));
          const socialWidth=homeNumber(socialSettings.socialFeedWidth,25,20,50);
          const content=attachSocial&&baseContent!==null?<div className="ts-social-hero-block" style={{"--social-hero-width":`${socialWidth}fr`,"--social-main-width":`${100-socialWidth}fr`} as CSSProperties}><div style={{minWidth:0}}>{baseContent}</div><div style={{minWidth:0}}>{socialFor(block.settings)}</div></div>:baseContent;
          const settings=block.settings;
          const heading=<BlockHeading settings={settings} language={language}/>;
          if(content===null && settings?.heading?.enabled!==true)return null;
          const animation=settings?.enterAnimation;
          const reveal=animation==="FADE"?"cms-reveal cms-anim-fade":animation==="FADE_UP"?"cms-reveal cms-anim-fade-up":animation==="ZOOM_IN"?"cms-reveal cms-anim-zoom-in":"";
          const hover=settings?.hoverEffect;
          const hoverClass=hover==="LIFT"?"cms-hover-lift":hover==="ZOOM"?"cms-hover-zoom":hover==="BRIGHTEN"?"cms-hover-brighten":"";
          return <div key={block.id} className="homepage-block" data-homepage-block={block.id} data-block-type={block.type} data-desktop-height={homeNumber(settings?.blockHeightPx,0,0,1600)>0?"custom":undefined} data-mobile-height={homeNumber(settings?.blockMobileHeightPx,0,0,1200)>0?"custom":undefined} style={homeBlockMargin(settings)}>
            <div className="homepage-block-inner" style={homeBlockDimensions(settings)}>{heading}<div className={`homepage-block-content ${reveal} ${hoverClass}`}>{content}</div></div>
          </div>;
        }}/>
      </main>


    </>
  );
}


function FullBleedHero({
  item,
  settings,
  panel, panelTheme, navigation, products, editorialTypography, language,
}: {
  item: HomepageItem;
  settings: Record<string, any>;
  language: StorefrontLanguage;
  panel: HeroPanelConfig; panelTheme:string; navigation:unknown; products:HomeProduct[]; editorialTypography?:HeroTypography;
}) {
  const heightVh = Math.max(45, Math.min(100, Number(settings?.heightVh || 82)));
  const overlayOpacity = Math.max(
    0,
    Math.min(0.7, Number(settings?.overlayOpacity ?? 0.24)),
  );
  const align = item.style?.textAlign === "CENTER" || item.style?.textAlign === "RIGHT" || item.style?.textAlign === "LEFT" ? item.style.textAlign :
    settings?.contentAlign === "CENTER"
      ? "CENTER"
      : settings?.contentAlign === "RIGHT"
        ? "RIGHT"
        : "LEFT";

  const presentation=homeItemPresentation(item);
  const hasPanel=panel.enabled && (panel.mode==="SOCIAL"||panel.blocks.some(b=>b.enabled));
  const panelBelow=hasPanel && panel.desktopLayout==="BAND";
  const categoryPanel=hasPanel ? <div className={`hero-video-category-stage${panel.background==="TRANSPARENT"?" hero-video-category-transparent":""}`}>
    <HeroRightPanel language={language} config={panel} theme={panelTheme} products={products} navigation={navigation} editorialTypography={editorialTypography}/>
  </div> : null;
  const isVideo=item.mediaType === "video";
  const themeHex=/^#[0-9a-f]{6}$/i.test(panelTheme)?panelTheme:"#F4EFE7";
  const rgb=[1,3,5].map(i=>parseInt(themeHex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4));
  const panelInk=0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2]>0.179?"#191916":"#ffffff";
  return (
    <>
    <section
      className={`cms-fullbleed-hero ${presentation.className} align-${align.toLowerCase()}${hasPanel && !panelBelow && panel.desktopLayout!=="RAIL" ? " hero-with-panel" : ""}${hasPanel && !panelBelow && panel.mobileEnabled ? " hero-panel-mobile" : ""}${isVideo ? " hero-video-responsive" : ""}`} 
      style={{
        ...presentation.style,
        minHeight: `${heightVh}vh`,
        ["--fullbleed-overlay" as any]: overlayOpacity,
        ["--hero-panel-width" as any]: `${panel.width}%`,
        ["--hero-panel-inset" as any]: `${panel.inset}px`,
        ["--hero-mobile-theme" as any]: themeHex,
        ["--hero-mobile-ink" as any]: panelInk,
      }}
    >
      <div className="hero-video-stage">
      {isVideo ? <HeroVideoMedia key={item.id} item={item} theme={panelTheme}/> : (
        <div className="cms-fullbleed-media"><HeroSlider item={item} fallbackImage="" className="cms-fullbleed-slider"/></div>
      )}

      {!isVideo && <div className="cms-fullbleed-overlay" />}

      <div className="cms-fullbleed-content" style={item.style?.textPositionY||item.style?.textAlign?{...cmsTextContainerStyle(item),width:"auto",maxWidth:"none",display:"flex",flexDirection:"column",alignItems:align==="CENTER"?"center":align==="RIGHT"?"flex-end":"flex-start"}:undefined}>
        {item.subtitleVi ? (
          <div className="cms-fullbleed-kicker cms-copy-subtitle" style={copyStyle(item,"subtitle")}>{item.subtitleVi}</div>
        ) : null}

        {item.titleVi ? <h1 className="cms-copy-title" style={copyStyle(item,"title")}>{item.titleVi}</h1> : null}
        {item.bodyVi ? <p className="cms-copy-body" style={copyStyle(item,"body")}>{item.bodyVi}</p> : null}

        {item.ctaVi ? (
          <Link
            href={item.link || "/collections/all"}
            className="cms-fullbleed-cta cms-copy-cta" style={copyStyle(item,"cta")}
          >
            {item.ctaVi}
          </Link>
        ) : null}
      </div>
      </div>
      {!panelBelow && categoryPanel}
    </section>
    {panelBelow && <div className="hero-category-band">{categoryPanel}</div>}
    </>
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
  item,
  href,
  title,
  main,
  hover,
}: {
  item: HomepageItem;
  href: string;
  title: string;
  main: string;
  hover: string;
}) {
  const presentation=homeItemPresentation(item);
  return (
    <Link href={href} className={`the1970-featured-card ${presentation.className}`} style={presentation.style}>
      {(title||item.subtitleVi) ? (
        <div className="the1970-featured-head">
          <span />
          {item.subtitleVi?<div>{title&&<h3 className="cms-copy-title" style={copyStyle(item,"title")}>{title}</h3>}<div className="cms-copy-subtitle" style={copyStyle(item,"subtitle")}>{item.subtitleVi}</div></div>:<h3 className="cms-copy-title" style={copyStyle(item,"title")}>{title}</h3>}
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
      {item.bodyVi&&<p className="cms-copy-body cms-featured-copy" style={copyStyle(item,"body")}>{item.bodyVi}</p>}{item.ctaVi&&<span className="cms-copy-cta cms-featured-copy" style={copyStyle(item,"cta")}>{item.ctaVi}</span>}
    </Link>
  );
}

function StorySplit({
  item,
  href,
  image,
  kicker,
  title,
  button,
}: {
  item: HomepageItem;
  href: string;
  image: string;
  kicker: string;
  title: string;
  button: string;
}) {
  const presentation=homeItemPresentation(item);
  return (
    <Link href={href} className={`the1970-story-media split ${presentation.className}`} style={presentation.style}>
      {image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={title || kicker || ""} />
          <div className="the1970-story-overlay" />
        </>
      ) : null}

      {(kicker || title || button || item.bodyVi) ? (
        <div className="the1970-story-content" style={item.style?.textPositionY||item.style?.textAlign?cmsTextContainerStyle(item):undefined}>
          {kicker ? (
            <div className="the1970-story-kicker cms-copy-subtitle" style={copyStyle(item,"subtitle")}>{kicker}</div>
          ) : null}

          {title ? <h2 className="cms-copy-title" style={copyStyle(item,"title")}>{title}</h2> : null}
          {item.bodyVi ? <p className="cms-copy-body" style={copyStyle(item,"body")}>{item.bodyVi}</p> : null}

          {button ? (
            <span className="the1970-story-btn cms-copy-cta" style={copyStyle(item,"cta")}>{button}</span>
          ) : null}
        </div>
      ) : null}
    </Link>
  );
}

function HeroVideoMedia({item,theme}:{item:HomepageItem;theme:string}) {
  const c=heroVideoConfig(item);
  const [mobile,setMobile]=useState(false);
  const [dimensions,setDimensions]=useState({width:0,height:0});
  const [ratios,setRatios]=useState<Record<string,number>>({});
  const area=useRef<HTMLDivElement>(null);
  const videos=useRef<Record<number,HTMLVideoElement|null>>({});
  const all=c.urls.slice(0,c.count).map((url,index)=>({url,index})).filter(v=>v.url.trim());
  const shown=mobile&&c.mobile==="first"?all.slice(0,1):all;
  const selected=shown.find(v=>v.index===c.audioIndex)?.index??shown[0]?.index??-1;
  const sourceKey=shown.map(v=>`${v.index}:${v.url}`).join("|");
  useEffect(()=>{const q=window.matchMedia("(max-width:767px)");const update=()=>setMobile(q.matches);update();q.addEventListener("change",update);return()=>q.removeEventListener("change",update);},[]);
  useEffect(()=>{const el=area.current;if(!el)return;const update=()=>setDimensions({width:el.clientWidth,height:el.clientHeight});update();const ro=new ResizeObserver(update);ro.observe(el);return()=>ro.disconnect();},[]);
  const initialSoundUsed=useRef(false);
  const manualPaused=useRef(new Set<string>());
  const commands=useRef<{pause:(index:number)=>void;sound:(index:number)=>void}|null>(null);
  const [playback,setPlayback]=useState<Record<number,{paused:boolean;muted:boolean}>>({});
  useEffect(()=>{
    const root=area.current;
    const group=root?.querySelector<HTMLElement>(".hero-video-group");
    if(!group)return;
    const entries=shown.flatMap(({index,url})=>{
      const v=videos.current[index];
      return v?[{index,v,key:`${index}:${url}`}]:[];
    });
    const active=entries.find(e=>e.index===selected);
    let disposed=false, inView=false, visible=false, revision=0;
    let audible:HTMLVideoElement|null=null;
    const update=()=>{if(!disposed)setPlayback(Object.fromEntries(entries.map(({index,v})=>[index,{paused:v.paused,muted:v.muted}])));};
    const allowed=(e:typeof entries[number])=>!manualPaused.current.has(e.key);
    const playSilent=(e:typeof entries[number])=>{
      e.v.muted=true;e.v.loop=true;
      if(visible&&allowed(e))void e.v.play().catch(update);
    };
    const stopSound=()=>{revision++;audible=null;entries.forEach(({v})=>{v.muted=true;v.loop=true;});update();};
    const pauseAll=()=>{stopSound();entries.forEach(({v})=>v.pause());update();};
    pauseAll();
    function startSound(e:typeof entries[number],restart:boolean){
      if(disposed||!visible||!allowed(e))return;
      stopSound();
      const ticket=revision;
      if(restart){try{e.v.currentTime=0;}catch{/* metadata pending */}}
      e.v.loop=!c.soundOnce;e.v.volume=c.volume/100;e.v.muted=false;audible=e.v;
      void e.v.play().catch(()=>{
        if(disposed||ticket!==revision)return;
        stopSound();playSilent(e);update();
      });
      update();
    }
    function syncVisibility(){
      const next=(!c.pauseOffscreen||inView)&&!document.hidden;
      if(next===visible)return;
      visible=next;
      if(!visible){pauseAll();return;}
      entries.forEach(playSilent);
      if(c.soundDefault&&active&&!initialSoundUsed.current&&allowed(active)){
        initialSoundUsed.current=true;startSound(active,true);
      }
      update();
    }
    commands.current={
      pause(index){
        const e=entries.find(x=>x.index===index);if(!e)return;
        if(manualPaused.current.has(e.key)||e.v.paused){
          manualPaused.current.delete(e.key);playSilent(e);
        }else{
          manualPaused.current.add(e.key);
          if(audible===e.v)stopSound();
          e.v.pause();
        }
        update();
      },
      sound(index){
        const e=entries.find(x=>x.index===index);if(!e||!visible)return;
        initialSoundUsed.current=true;
        if(audible===e.v&&!e.v.muted){stopSound();return;}
        manualPaused.current.delete(e.key);
        startSound(e,true);
      }
    };
    const handlers=entries.map(e=>{
      const ended=()=>{
        if(audible!==e.v)return;
        stopSound();
        if(visible&&allowed(e)){e.v.currentTime=0;playSilent(e);}
      };
      e.v.addEventListener("ended",ended);
      for(const event of ["play","pause","volumechange"])e.v.addEventListener(event,update);
      return ()=>{e.v.removeEventListener("ended",ended);for(const event of ["play","pause","volumechange"])e.v.removeEventListener(event,update);};
    });
    function onVideoClick(event:MouseEvent){
      const e=entries.find(x=>x.v===event.target);
      if(e&&c.clickReplay&&visible&&allowed(e)){
        initialSoundUsed.current=true;startSound(e,true);
      }
    }
    const observer=new IntersectionObserver(changes=>{
      const entry=changes[0];if(disposed||!entry)return;
      inView=entry.isIntersecting&&entry.intersectionRatio>=0.5;syncVisibility();
    },{threshold:[0,0.5]});
    observer.observe(group);
    syncVisibility();
    group.addEventListener("click",onVideoClick);
    document.addEventListener("visibilitychange",syncVisibility);
    return()=>{
      disposed=true;commands.current=null;observer.disconnect();
      group.removeEventListener("click",onVideoClick);
      document.removeEventListener("visibilitychange",syncVisibility);
      handlers.forEach(remove=>remove());pauseAll();
    };
  },[sourceKey,selected,c.soundDefault,c.volume,c.soundOnce,c.pauseOffscreen,c.clickReplay]);
  const controlStyle:CSSProperties={display:"inline-flex",alignItems:"center",justifyContent:"center",width:36,height:36,padding:0,border:0,borderRadius:0,background:"transparent",color:"white",cursor:"pointer",pointerEvents:"auto",touchAction:"manipulation",filter:"drop-shadow(0 1px 2px rgba(0,0,0,.8))"};
  const natural=c.sizing==="natural";
  const weights=shown.map(v=>ratios[v.url]||(c.layout==="wide"?16/9:9/16));
  const sum=weights.reduce((a,b)=>a+b,0)||1;
  const gaps=Math.max(0,shown.length-1)*c.gap;
  const maxWidth=dimensions.width*c.width/100;
  const groupWidth=natural&&dimensions.height&&maxWidth?Math.min(maxWidth,dimensions.height*sum+gaps):maxWidth||`${c.width}%`;
  const background=c.background==="custom"?c.backgroundColor:c.background==="transparent"?"transparent":theme||"#f5efe8";
  return <>
    <div className="cms-fullbleed-media hero-video-media" data-mobile-mode={c.mobile} ref={area} style={{background,display:"flex",alignItems:"center",justifyContent:c.align==="left"?"flex-start":c.align==="right"?"flex-end":"center"}}>
      <div className="hero-video-group" style={{width:groupWidth,maxWidth:"100%",height:"100%",minWidth:0,display:"grid",gridTemplateColumns:shown.map((_,i)=>`minmax(0,${natural?weights[i]:1}fr)`).join(" "),gap:c.gap,alignItems:"center"}}>
        {shown.map(({url,index})=><div className="hero-video-cell" key={`${index}:${url}`} style={{height:natural&&dimensions.width&&dimensions.height?Math.min(dimensions.height,Math.max(0,(Number(groupWidth)-gaps)/sum)):"100%",minWidth:0,overflow:"hidden",position:"relative"}}>
          <video ref={el=>{videos.current[index]=el;}} src={url} muted loop playsInline preload="metadata" onLoadedMetadata={e=>{const v=e.currentTarget;if(v.videoWidth&&v.videoHeight)setRatios(old=>({...old,[url]:v.videoWidth/v.videoHeight}));}} onError={e=>{e.currentTarget.muted=true;}} style={{display:"block",width:"100%",height:"100%",objectFit:`var(--cms-image-fit, ${natural||c.fit==="contain"?"contain":"cover"})` as CSSProperties["objectFit"],objectPosition:"var(--cms-image-position, center)",filter:"brightness(calc(1 - var(--fullbleed-overlay, 0.24)))",position:"absolute",inset:0}}/>
          <div style={{position:"absolute",left:8,bottom:8,zIndex:5,display:"flex",gap:2,alignItems:"center",pointerEvents:"auto"}}>
            {c.showMute&&<button type="button" style={controlStyle} aria-label={playback[index]?.muted===false?`Tắt tiếng video ${index+1}`:`Bật tiếng video ${index+1}`} aria-pressed={playback[index]?.muted===false} onClick={e=>{e.preventDefault();e.stopPropagation();commands.current?.sound(index);}}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>{playback[index]?.muted===false?<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>:<path d="m16 9 6 6m0-6-6 6"/>}</svg>
            </button>}
            {c.showPause&&<button type="button" style={controlStyle} aria-label={playback[index]?.paused===false?`Tạm dừng video ${index+1}`:`Phát video ${index+1}`} onClick={e=>{e.preventDefault();e.stopPropagation();commands.current?.pause(index);}}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{playback[index]?.paused===false?<path d="M9 5v14m6-14v14"/>:<path d="m8 5 12 7-12 7z"/>}</svg>
            </button>}
          </div>
        </div>)}
      </div>
    </div>
  </>;
}


function homeFont(value:unknown):string|undefined {
  if(typeof value==="string"&&value.startsWith("GF:"))return fontFamily(value);
  switch(value){case "SERIF":return 'Georgia, "Times New Roman", serif';case "SANS":return 'Arial, sans-serif';case "TIMES":return '"Times New Roman", Times, serif';case "BASKERVILLE":return 'Baskerville, Georgia, serif';case "SYSTEM":return '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';case "VERDANA":return 'Verdana, sans-serif';default:return undefined;}
}
function homeTextColor(value:unknown){return typeof value==="string"&&/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim())?value.trim():undefined;}
function textHoverClass(s:Record<string,any>){return ["COLOR","UNDERLINE","FADE","LIFT"].includes(s.textHoverEffect)?`cms-text-hover-${s.textHoverEffect.toLowerCase()}`:"";}
function cardTextVariables(s:Record<string,any>){
  const vars:Record<string,string|number>={};
  for(const role of ["title","subtitle","body","cta"]){
    const color=homeTextColor(s[`${role}Color`]);if(color)vars[`--cms-${role}-color`]=color;
    const font=homeFont(s[`${role}Font`]);if(font)vars[`--cms-${role}-font`]=font;
    const raw=s[`${role}FontSizePx`];if(raw!=null&&raw!==""&&Number.isFinite(Number(raw)))vars[`--cms-${role}-size`]=`${homeNumber(raw,20,8,120)}px`;
  }
  if(s.titleFontWeight!=null)vars['--cms-title-weight']=homeNumber(s.titleFontWeight,400,100,900);
  if(s.titleLineHeight!=null)vars['--cms-title-leading']=homeNumber(s.titleLineHeight,1.08,.8,2);
  if(s.titleLetterSpacingPx!=null)vars['--cms-title-tracking']=`${homeNumber(s.titleLetterSpacingPx,0,-2,12)}px`;
  const hover=homeTextColor(s.textHoverColor);if(hover)vars['--cms-hover-color']=hover;
  return vars;
}
function BlockHeading({settings,language}:{settings:HomeBlockSettings;language:StorefrontLanguage}){
  const h=settings?.heading;if(!h||h.enabled!==true)return null;
  const title=language==="en"?homepageEnglish(h.titleVi||"",h.titleEn):h.titleVi||h.titleEn||"";
  const subtitle=language==="en"?homepageEnglish(h.subtitleVi||"",h.subtitleEn):h.subtitleVi||h.subtitleEn||"";
  if(!title&&!subtitle)return null;
  const link=typeof h.link==="string"&&(/^(https?:\/\/|\/(?!\/)|#)/i.test(h.link.trim()))?h.link.trim():"";
  const x=homeNumber(h.paddingXPx,32,0,240);
  const style={...cardTextVariables(h),"--cms-title-color":homeTextColor(h.titleColor)||"#111111","--cms-subtitle-color":homeTextColor(h.subtitleColor)||"#111111","--cms-title-font":homeFont(h.titleFont)||homeFont("SERIF"),"--cms-subtitle-font":homeFont(h.subtitleFont)||homeFont("SERIF"),"--cms-title-size":`${homeNumber(h.titleFontSizePx,48,12,120)}px`,"--cms-subtitle-size":`${homeNumber(h.subtitleFontSizePx,20,8,60)}px`,"--cms-heading-title-mobile":`${homeNumber(h.titleMobileSizePx,30,12,80)}px`,"--cms-heading-subtitle-mobile":`${homeNumber(h.subtitleMobileSizePx,15,8,40)}px`,"--cms-title-weight":homeNumber(h.titleFontWeight,400,100,900),"--cms-heading-gap":`${homeNumber(h.lineGapPx,6,0,80)}px`,"--cms-heading-x":`${x}px`,paddingTop:homeNumber(h.paddingTopPx,24,0,240),paddingBottom:homeNumber(h.paddingBottomPx,24,0,240),maxWidth:homeNumber(h.maxWidthPx,0,0,2400)||undefined,textAlign:h.align==="CENTER"?"center":h.align==="RIGHT"?"right":"left"} as CSSProperties;
  return <header className={`cms-block-heading ${textHoverClass(h)}`} style={style}>{title&&<h2 className="cms-copy-title">{link?<Link href={link}>{title}</Link>:title}</h2>}{subtitle&&<p className="cms-copy-subtitle">{subtitle}</p>}</header>;
}

function copyStyle(item:HomepageItem|null|undefined,role:"title"|"subtitle"|"body"|"cta"):CSSProperties {
  const s=item?.style||{};const result:CSSProperties={};
  const color=homeTextColor(s[`${role}Color`]);if(color)result.color=color;
  const font=homeFont(s[`${role}Font`]);if(font)result.fontFamily=font;
  const raw=s[`${role}FontSizePx`];if(raw!=null&&raw!==""&&Number.isFinite(Number(raw)))result.fontSize=`min(${homeNumber(raw,20,8,120)}px, ${role==="title"?"var(--mobile-cms-title-limit,120px)":role==="subtitle"?"var(--mobile-cms-subtitle-limit,40px)":"var(--mobile-cms-body-limit,60px)"})`;
  if(role==="title"){if(s.titleFontWeight!=null)result.fontWeight=homeNumber(s.titleFontWeight,400,100,900);if(s.titleLineHeight!=null)result.lineHeight=homeNumber(s.titleLineHeight,1.08,.8,2);if(s.titleLetterSpacingPx!=null)result.letterSpacing=homeNumber(s.titleLetterSpacingPx,0,-2,12);}
  return result;
}

function FlexibleMediaGrid({block,language,theme}:{block:HomepageConfig["blocks"][number];language:StorefrontLanguage;theme:string}){
 const s=block.settings||{};const cols=Math.round(homeNumber(s.flexColumns,2,1,6)),mcols=Math.round(homeNumber(s.flexMobileColumns,1,1,4));const items=(block.items||[]).filter(isVisibleHomeItem);
 const local=(vi:string,en:string)=>language==="en"?homepageEnglish(vi||"",en):vi||en||"";
 return <section className={`home-flex-grid${s.mediaCarousel?" campaign-carousel":""}`} style={{"--campaign-carousel-width":`${homeNumber(s.carouselWidth,32,20,100)}%`,"--campaign-carousel-mobile":`${homeNumber(s.carouselMobileWidth,65,20,100)}%`,"--flex-cols":cols,"--flex-mcols":mcols,"--flex-gap":`${homeNumber(s.flexGap,12,0,200)}px`,"--flex-row-gap":`${homeNumber(s.flexRowGap,12,0,200)}px`,"--flex-mgap":`${homeNumber(s.flexMobileGap,8,0,200)}px`,"--flex-mrow-gap":`${homeNumber(s.flexMobileRowGap,8,0,200)}px`} as CSSProperties}>{items.map(item=>{const st=item.style||{},presentation=homeItemPresentation(item);const span=Math.round(homeNumber(st.flexSpan,1,1,cols)),mspan=Math.round(homeNumber(st.flexMobileSpan,1,1,mcols));const ratio=(v:unknown)=>typeof v==="string"&&/^\d{1,2}:\d{1,2}$/.test(v)?v.replace(":","/"):"4/5";const link=typeof item.link==="string"&&/^(https?:\/\/|\/(?!\/)|#)/i.test(item.link)?item.link:"";const cta=local(item.ctaVi,item.ctaEn);const isVideo=item.mediaType==="video";const image=firstImage(item);const textStyle=(role:"title"|"subtitle"|"body"|"cta")=>({...copyStyle(item,role),fontSize:"var(--flex-desktop-size)","--flex-desktop-size":`${homeNumber(st[role+"FontSizePx"],role==="title"?32:14,8,120)}px`,"--flex-mobile-size":`${homeNumber(st[role+"MobileSizePx"],role==="title"?24:14,8,100)}px`} as CSSProperties);
 return <article key={item.id} data-homepage-item={item.id} className={`home-flex-item ${presentation.className}`} style={{...presentation.style,gridColumn:undefined,"--flex-width":`${homeNumber(st.flexWidthPct,100,10,100)}%`,"--flex-mwidth":`${homeNumber(st.flexMobileWidthPct,100,10,100)}%`,"--flex-left":st.flexAlign==="LEFT"?"0":"auto","--flex-right":st.flexAlign==="RIGHT"?"0":"auto","--flex-mleft":st.flexMobileAlign==="LEFT"?"0":"auto","--flex-mright":st.flexMobileAlign==="RIGHT"?"0":"auto","--flex-carousel-item":homeNumber(st.flexCarouselWidth,0,0,100)?`${homeNumber(st.flexCarouselWidth,32,20,100)}%`:"var(--campaign-carousel-width)","--flex-mcarousel-item":homeNumber(st.flexMobileCarouselWidth,0,0,100)?`${homeNumber(st.flexMobileCarouselWidth,65,20,100)}%`:"var(--campaign-carousel-mobile)","--flex-span":span,"--flex-mspan":mspan,"--flex-start":st.flexNewRow===true?1:"auto","--flex-mstart":st.flexMobileNewRow===true?1:"auto","--flex-ratio":ratio(st.flexRatio),"--flex-mratio":ratio(st.flexMobileRatio||st.flexRatio),"--flex-height":homeNumber(st.flexHeight,0,0,1600)?`${homeNumber(st.flexHeight,0,0,1600)}px`:"var(--home-block-height-desktop,auto)","--flex-mheight":homeNumber(st.flexMobileHeight,0,0,1200)?`${homeNumber(st.flexMobileHeight,0,0,1200)}px`:"var(--home-block-height-mobile,auto)","--flex-inset":`${homeNumber(st.flexInset,0,0,100)}px`,"--flex-shade":homeNumber(st.flexOverlay,24,0,85)/100} as CSSProperties}><div className={`home-flex-media${s.innerFrame?" campaign-frame":""}`} style={{"--campaign-frame-inset":`${homeNumber(s.frameInset,10,0,50)}px`,"--campaign-frame-width":`${homeNumber(s.frameWidth,1,1,8)}px`,"--campaign-frame-radius":`${homeNumber(s.frameRadius,12,0,60)}px`,"--campaign-frame-color":typeof s.frameColor==="string"&&/^#[0-9a-f]{3,8}$/i.test(s.frameColor)?s.frameColor:"#c8b47b"} as CSSProperties}>{isVideo?<HeroVideoMedia item={item} theme={theme}/>:image?<HeroSlider item={item} fallbackImage={image}/>:null}<div className="home-flex-shade"/><div className="home-flex-copy" style={{justifyContent:st.textPositionY==="TOP"?"flex-start":st.textPositionY==="CENTER"?"center":"flex-end",textAlign:st.textAlign==="LEFT"?"left":st.textAlign==="RIGHT"?"right":"center",padding:`${homeNumber(st.textInsetYPx,20,0,240)}px ${homeNumber(st.textInsetXPx,20,0,240)}px`,alignItems:st.textAlign==="LEFT"?"flex-start":st.textAlign==="RIGHT"?"flex-end":"center"}}>{local(item.subtitleVi,item.subtitleEn)&&<span className="cms-copy-subtitle" style={textStyle("subtitle")}>{local(item.subtitleVi,item.subtitleEn)}</span>}{local(item.titleVi,item.titleEn)&&<h2 className="cms-copy-title" style={textStyle("title")}>{local(item.titleVi,item.titleEn)}</h2>}{local(item.bodyVi,item.bodyEn)&&<p className="cms-copy-body" style={textStyle("body")}>{local(item.bodyVi,item.bodyEn)}</p>}{cta&&(link?<Link className="home-flex-cta cms-copy-cta" href={link} style={textStyle("cta")}>{cta}</Link>:<span className="home-flex-cta cms-copy-cta" style={textStyle("cta")}>{cta}</span>)}</div>{link&&!cta&&!isVideo&&item.images.length<=1&&<Link className="home-flex-hit" aria-label={local(item.titleVi,item.titleEn)||"Xem thêm"} href={link}/>}</div></article>;
 })}</section>;
}
