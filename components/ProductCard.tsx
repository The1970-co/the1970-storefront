"use client";
import Image from "next/image";
import {productPath} from "@/lib/storefront-url";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import type {StorefrontProduct,MarketCode} from "@/types/storefront";
import ProductSpin360,{hasSpin360} from "@/components/ProductSpin360";

export default function ProductCard({p,market}:{p:StorefrontProduct;market:MarketCode}){
  const [quick,setQuick]=useState(false);
  const prices=p.variants.map(v=>v.price).filter(v=>v>0);
  const price=prices.length?Math.min(...prices):0;
  const available=p.variants.some(v=>v.stock>0);
  const priceText=new Intl.NumberFormat(market==='VN'?'vi-VN':'en-US',{style:'currency',currency:market==='VN'?'VND':'USD',maximumFractionDigits:0}).format(price);
  const href=productPath(p.slug);
  return <article className="card product-card collection-product-card">
    <div className="ph collection-product-photo">
      <Link href={href} aria-label={p.name}>{p.imageUrl&&<Image src={p.imageUrl} alt={p.name} width={800} height={1000} sizes="(max-width:800px) 50vw, 33vw"/>}</Link>
      <div className={`product-actions${hasSpin360(p.spin360)?" has-spin360":""}`}>
        <button type="button" className="btn-quickview" onClick={()=>setQuick(true)}>Quick View</button>
        {available?<Link href={href} className="btn-buy">{market==='VN'?"Chọn size":"Select size"}</Link>:<button type="button" className="btn-buy" disabled>{market==='VN'?"Hết hàng":"Sold out"}</button>}
        <ProductSpin360 spin={p.spin360} name={p.name} compact/>
      </div>
    </div>
    <Link href={href}><h3>{p.name}</h3><div className="muted">{p.category||"THE 1970"}</div><div className="price">{priceText}</div></Link>
    {quick && typeof document!=="undefined"?createPortal(<QuickProduct p={p} href={href} price={priceText} available={available} onClose={()=>setQuick(false)}/>,document.body):null}
  </article>;
}
function QuickProduct({p,href,price,available,onClose}:{p:StorefrontProduct;href:string;price:string;available:boolean;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current;const previous=document.body.style.overflow;const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;document.body.style.overflow="hidden";el?.showModal();return()=>{el?.close();document.body.style.overflow=previous;opener?.focus();};},[]);
  return <dialog ref={ref} className="collection-quick-dialog" aria-label={`Xem nhanh ${p.name}`} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="quickview-grid"><div className="quickview-media"><img src={p.imageUrl||"/placeholder.svg"} alt={p.name}/></div><div className="quickview-info"><button type="button" className="quickview-close" aria-label="Đóng" onClick={onClose}>×</button><div className="quickview-kicker">THE 1970</div><h2>{p.name}</h2><div className="quickview-price">{price}</div><p className="quickview-desc">{p.description||""}</p><div className="quickview-actions">{available?<Link href={href} className="quickview-addcart">Chọn màu / size</Link>:<button className="quickview-addcart" disabled>Hết hàng</button>}<Link href={href} className="quickview-link">Xem chi tiết</Link></div><ProductSpin360 spin={p.spin360} name={p.name}/></div></div>
  </dialog>;
}
