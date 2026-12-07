"use client";
import {homepageEnglish} from "@/lib/homepage-language";
import type {StorefrontLanguage} from "@/lib/storefront-language";
import Link from "next/link";
import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {heroAction,heroBackground,heroMixedRows,heroRows,normalizeHeroPanel,heroTypography,type HeroTypography,type HeroPanelConfig,type HeroBlock} from "@/lib/hero-panel";
import {includedCollectionSlugs} from "@/lib/website-collection-tree";
import type {HomeProduct} from "./StorefrontHomeClient";
import "./hero-right-panel.css";
import "./hero-category-layouts.css";
export default function HeroRightPanel({config,theme,products,navigation,editorialTypography,language="vi"}:{language?:StorefrontLanguage;config:HeroPanelConfig;theme:string;products:HomeProduct[];navigation:unknown;editorialTypography?:HeroTypography}){
 const t=(vi:string,en:string)=>language==="en"?en:vi;
 const blockTitle=(block:HeroBlock)=>language==="en"?homepageEnglish(block.title):block.title;
 const c=normalizeHeroPanel(config);const [mobile,setMobile]=useState(false);
 useEffect(()=>{const m=window.matchMedia("(max-width:767px)");const change=()=>setMobile(m.matches);change();m.addEventListener("change",change);return()=>m.removeEventListener("change",change)},[]);
 const blocks=c.blocks.filter(b=>b.enabled);
 const action=(b:HeroBlock)=>heroAction(c,b,mobile);
 const rail=c.desktopLayout==="RAIL";
 const explore=blocks.filter(b=>action(b)==="EXPLORE");
 const band=c.desktopLayout==="BAND";
 const defaultId=(mobile&&!c.mobileAutoOpen)||(!mobile&&rail)?"":explore.find(b=>b.id===c.defaultBlockId)?.id || (c.mode==="PINTEREST"||(mobile&&c.mobileAutoOpen)?explore[0]?.id:undefined) || "";
 const resultsRef=useRef<HTMLElement>(null);const categoriesRef=useRef<HTMLDivElement>(null);const scrollOnOpen=useRef(false);const [activeId,setActiveId]=useState<string|null>(null);const [limit,setLimit]=useState(c.initialCount);
 const selected=explore.find(b=>b.id===(activeId??defaultId));
 useEffect(()=>{setLimit(c.initialCount);if(mobile&&selected&&scrollOnOpen.current){scrollOnOpen.current=false;resultsRef.current?.scrollIntoView({block:"start",behavior:"auto"});}},[selected?.id,c.initialCount,mobile]);
 const items=useMemo(()=>{if(!selected)return [];const slugs=includedCollectionSlugs(selected.collectionSlug,navigation);return products.filter(p=>selected.collectionSlug==="all"||p.websiteCategorySlugs?.some(s=>slugs.has(s.toLowerCase()))).sort((a,b)=>(Date.parse(b.publishedAt||"")||0)-(Date.parse(a.publishedAt||"")||0));},[products,navigation,selected?.collectionSlug]);
 if(!c.enabled||!blocks.length)return null;
 const mixed=c.desktopLayout==="MIXED";
 const cols=mixed?2:mobile?c.mobileColumns:c.columns;
 const rows=mobile?[blocks.map(b=>({...b,ratio:b.mobileRatio||b.ratio}))]:mixed?heroMixedRows(blocks):heroRows(blocks,cols,mobile);const productCols=mobile?c.mobileProductColumns:c.productColumns;
 const typography=heroTypography(c,editorialTypography);const cssSize=(v:string|number)=>typeof v==="number"?`${v}px`:v;
 const style={"--hp-band-count":blocks.length,"--hp-band-shade":(c.bandShade??38)/100,"--hp-rail-width":`${c.railWidth??72}px`,"--hp-title-font":typography.titleFamily,"--hp-title-size":cssSize(typography.titleSize),"--hp-title-weight":typography.titleWeight,"--hp-title-leading":typography.titleLineHeight,"--hp-subtitle-font":typography.subtitleFamily,"--hp-subtitle-size":cssSize(typography.subtitleSize),"--hp-text-align":c.textAlign.toLowerCase(),"--hp-title-case":c.titleCase==="UPPERCASE"?"uppercase":"none","--hp-width":`${c.width}%`,"--hp-inset":`${c.inset}px`,"--hp-gap":`${c.gap}px`,"--hp-padding":`${c.padding}px`,"--hp-radius":`${c.radius}px`,"--hp-image-radius":`${c.imageRadius}px`,"--hp-font":`${c.fontSize}px`,"--hp-columns":cols,"--hp-product-columns":productCols,"--hp-mobile-card-width":`calc(${100/c.mobileColumns}% - ${c.mobileGap*(c.mobileColumns-1)/c.mobileColumns}px)`,"--hp-mobile-height":`${c.mobileHeight}px`,"--hp-mobile-width":`${c.mobilePanelWidth}%`,"--hp-mobile-category-width":`${c.mobileCategoryWidth}%`,"--hp-mobile-gap":`${c.mobileGap}px`,"--hp-mobile-padding":`${c.mobilePadding}px`,"--hp-mobile-label-size":`${c.mobileLabelSize}px`,"--hp-product-name-size":`${c.productNameSize}px`,"--hp-mobile-product-name-size":`${c.mobileProductNameSize}px`,"--hp-mobile-results-title-size":`${c.mobileResultsTitleSize}px`,background:heroBackground(c,theme),color:c.textColor} as CSSProperties;
 function blockContent(b:HeroBlock){return <>{b.imageUrl?<img src={b.imageUrl} alt="" style={{aspectRatio:b.ratio.replace(":","/")}} loading="eager" decoding="async"/>:<span className="hp-placeholder" style={{aspectRatio:b.ratio.replace(":","/")}}/>}<span className="hp-block-label">{blockTitle(b)}<span className="hp-band-arrow" aria-hidden>→</span></span></>}
 return <aside aria-label={t("Khám phá bộ sưu tập","Explore collections")} className={`hero-right-panel hp-layout-${(c.desktopLayout??"GRID").toLowerCase()} hp-${c.position.toLowerCase()}${c.mobileEnabled?" hp-mobile-enabled":""}${selected?" hp-results-open":""}${c.typographyMode==="EDITORIAL"?" hp-editorial-labels":""}`} style={style} onScroll={e=>{const n=e.currentTarget;if(selected&&limit<items.length&&n.scrollHeight-n.scrollTop-n.clientHeight<80)setLimit(old=>Math.min(items.length,old+c.initialCount));}}>
  {band && c.bandImageUrl && <img className="hp-band-background" src={c.bandImageUrl} alt="" loading="lazy" decoding="async"/>}
  {band && <h2 className="hp-band-heading">{t("Danh mục sản phẩm","Shop by category")}</h2>}
  <div ref={categoriesRef} className="hp-category-rows">{rows.map((row,i)=><div className="hp-category-row" key={i}>{row.map(b=>action(b)==="EXPLORE"?<button key={b.id} type="button" aria-pressed={selected?.id===b.id} className={`hp-block${selected?.id===b.id?" hp-active":""}`} style={{gridColumn:`span ${b.span}`,"--hp-rail-scale":(b.railScale??100)/100} as CSSProperties} onClick={()=>{scrollOnOpen.current=mobile&&selected?.id!==b.id;setActiveId(selected?.id===b.id?"":b.id);setLimit(c.initialCount);}}>{blockContent(b)}</button>:(b.link||b.collectionSlug)?<Link key={b.id} className="hp-block" href={b.link||`/collections/${encodeURIComponent(b.collectionSlug)}`} style={{gridColumn:`span ${b.span}`,"--hp-rail-scale":(b.railScale??100)/100} as CSSProperties}>{blockContent(b)}</Link>:<div key={b.id} className="hp-block" style={{gridColumn:`span ${b.span}`,"--hp-rail-scale":(b.railScale??100)/100} as CSSProperties}>{blockContent(b)}</div>)}</div>)}</div>
  {selected&&<section ref={resultsRef} className="hp-results" aria-label={`${blockTitle(selected)} · ${t("Mới nhất","Latest")}`}>
    <div className="hp-results-header"><strong className="hp-results-title">{blockTitle(selected)} · {t("Mới nhất","Latest")}</strong><Link href={`/collections/${encodeURIComponent(selected.collectionSlug)}`}>{t("Xem tất cả","View all")}</Link>{(mobile||rail)&&<button type="button" className="hp-close-results" onClick={()=>{setActiveId("");if(mobile)categoriesRef.current?.scrollIntoView({block:"start",behavior:"auto"});}} aria-label={t("Thu gọn sản phẩm","Hide products")}>{t("Thu gọn","Show less")}</button>}</div>
    {items.length?<div className="hp-masonry">{items.slice(0,limit).map(p=><Link href={`/products/${encodeURIComponent(p.slug)}`} className="hp-product" key={p.id}>{p.imageUrl?<img src={p.imageUrl} alt={p.name} loading="lazy"/>:<span className="hp-placeholder" style={{aspectRatio:"1/1"}}/>}{c.showName&&<span className="hp-product-name">{p.name}</span>}{c.showPrice&&p.price>0&&<span className="hp-product-price">{new Intl.NumberFormat("vi-VN").format(p.price)}đ</span>}</Link>)}</div>:<p className="hp-empty">{t("Chưa có sản phẩm đã đăng trong danh mục này.","No products in this collection yet.")}</p>}
    {limit<items.length&&<button type="button" className="hp-more" onClick={()=>setLimit(old=>old+c.initialCount)}>{t("Xem thêm sản phẩm","View more products")}</button>}
  </section>}
 </aside>
}
