"use client";
import Link from "next/link";
import {useEffect,useMemo,useState,type CSSProperties} from "react";
import {heroAction,heroBackground,heroRows,normalizeHeroPanel,heroTypography,type HeroTypography,type HeroPanelConfig,type HeroBlock} from "@/lib/hero-panel";
import {includedCollectionSlugs} from "@/lib/website-collection-tree";
import type {HomeProduct} from "./StorefrontHomeClient";
import "./hero-right-panel.css";
export default function HeroRightPanel({config,theme,products,navigation,editorialTypography}:{config:HeroPanelConfig;theme:string;products:HomeProduct[];navigation:unknown;editorialTypography?:HeroTypography}){
 const c=normalizeHeroPanel(config);const [mobile,setMobile]=useState(false);
 useEffect(()=>{const m=window.matchMedia("(max-width:767px)");const change=()=>setMobile(m.matches);change();m.addEventListener("change",change);return()=>m.removeEventListener("change",change)},[]);
 const blocks=c.blocks.filter(b=>b.enabled);const explore=blocks.filter(b=>heroAction(c,b)==="EXPLORE");
 const defaultId=explore.find(b=>b.id===c.defaultBlockId)?.id || (c.mode==="PINTEREST"?explore[0]?.id:undefined) || "";
 const [activeId,setActiveId]=useState<string|null>(null);const [limit,setLimit]=useState(c.initialCount);
 const selected=explore.find(b=>b.id===(activeId??defaultId));
 useEffect(()=>{setLimit(c.initialCount)},[selected?.id,c.initialCount]);
 const items=useMemo(()=>{if(!selected)return [];const slugs=includedCollectionSlugs(selected.collectionSlug,navigation);return products.filter(p=>selected.collectionSlug==="all"||p.websiteCategorySlugs?.some(s=>slugs.has(s.toLowerCase()))).sort((a,b)=>(Date.parse(b.publishedAt||"")||0)-(Date.parse(a.publishedAt||"")||0));},[products,navigation,selected?.collectionSlug]);
 if(!c.enabled||!blocks.length)return null;
 const cols=mobile?c.mobileColumns:c.columns;const productCols=mobile?c.mobileProductColumns:c.productColumns;
 const typography=heroTypography(c,editorialTypography);const cssSize=(v:string|number)=>typeof v==="number"?`${v}px`:v;
 const style={"--hp-title-font":typography.titleFamily,"--hp-title-size":cssSize(typography.titleSize),"--hp-title-weight":typography.titleWeight,"--hp-title-leading":typography.titleLineHeight,"--hp-subtitle-font":typography.subtitleFamily,"--hp-subtitle-size":cssSize(typography.subtitleSize),"--hp-text-align":c.textAlign.toLowerCase(),"--hp-title-case":c.titleCase==="UPPERCASE"?"uppercase":"none","--hp-width":`${c.width}%`,"--hp-inset":`${c.inset}px`,"--hp-gap":`${c.gap}px`,"--hp-padding":`${c.padding}px`,"--hp-radius":`${c.radius}px`,"--hp-image-radius":`${c.imageRadius}px`,"--hp-font":`${c.fontSize}px`,"--hp-columns":cols,"--hp-product-columns":productCols,"--hp-mobile-height":`${c.mobileHeight}px`,background:heroBackground(c,theme),color:c.textColor} as CSSProperties;
 function blockContent(b:HeroBlock){return <>{b.imageUrl?<img src={b.imageUrl} alt="" style={{aspectRatio:b.ratio.replace(":","/")}} loading="lazy"/>:<span className="hp-placeholder" style={{aspectRatio:b.ratio.replace(":","/")}}/>}<span className="hp-block-label">{b.title}</span></>}
 return <aside aria-label="Khám phá bộ sưu tập" className={`hero-right-panel hp-${c.position.toLowerCase()}${c.mobileEnabled?" hp-mobile-enabled":""}${c.typographyMode==="EDITORIAL"?" hp-editorial-labels":""}`} style={style} onScroll={e=>{const n=e.currentTarget;if(selected&&limit<items.length&&n.scrollHeight-n.scrollTop-n.clientHeight<80)setLimit(old=>Math.min(items.length,old+c.initialCount));}}>
  <div className="hp-category-rows">{heroRows(blocks,cols).map((row,i)=><div className="hp-category-row" key={i}>{row.map(b=>heroAction(c,b)==="EXPLORE"?<button key={b.id} type="button" aria-pressed={selected?.id===b.id} className={`hp-block${selected?.id===b.id?" hp-active":""}`} style={{gridColumn:`span ${b.span}`}} onClick={()=>{setActiveId(selected?.id===b.id?"":b.id);setLimit(c.initialCount);}}>{blockContent(b)}</button>:b.link?<Link key={b.id} className="hp-block" href={b.link} style={{gridColumn:`span ${b.span}`}}>{blockContent(b)}</Link>:<div key={b.id} className="hp-block" style={{gridColumn:`span ${b.span}`}}>{blockContent(b)}</div>)}</div>)}</div>
  {selected&&<section className="hp-results" aria-label={`${selected.title} mới nhất`}>
    <div className="hp-results-header"><strong className="hp-results-title">{selected.title} · Mới nhất</strong><Link href={`/collections/${encodeURIComponent(selected.collectionSlug)}`}>Xem tất cả</Link></div>
    {items.length?<div className="hp-masonry">{items.slice(0,limit).map(p=><Link href={`/products/${encodeURIComponent(p.slug)}`} className="hp-product" key={p.id}>{p.imageUrl?<img src={p.imageUrl} alt={p.name} loading="lazy"/>:<span className="hp-placeholder" style={{aspectRatio:"1/1"}}/>}{c.showName&&<span className="hp-product-name">{p.name}</span>}{c.showPrice&&p.price>0&&<span className="hp-product-price">{new Intl.NumberFormat("vi-VN").format(p.price)}đ</span>}</Link>)}</div>:<p className="hp-empty">Chưa có sản phẩm đã đăng trong danh mục này.</p>}
    {limit<items.length&&<button type="button" className="hp-more" onClick={()=>setLimit(old=>old+c.initialCount)}>Xem thêm sản phẩm</button>}
  </section>}
 </aside>
}
