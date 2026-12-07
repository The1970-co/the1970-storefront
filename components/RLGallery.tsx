"use client";
import { useRef, useState } from "react";
import { optimizedImage, imageSrcSet } from "./pdp-gallery-image";
import ProductImageZoomTarget from "./ProductImageZoomTarget";
import ProductSpin360, {type Spin360} from "@/components/ProductSpin360";
type Image = {url:string;alt:string};
export default function RLGallery({images,name,desktop,thumbnails,mobile,counter,onZoom,ratio,spin,language="vi"}:{language?:"vi"|"en";images:Image[];name:string;desktop:boolean;thumbnails:boolean;mobile:boolean;counter:boolean;onZoom?: (index:number)=>void;ratio:string;spin?:Spin360|null}){
 const t=(vi:string,en:string)=>language==="en"?en:vi;
 const [index,setIndex]=useState(0); const rail=useRef<HTMLDivElement>(null); const desktopPhotos=useRef<HTMLDivElement>(null);
 const current=Math.min(index,Math.max(0,images.length-1));
 function go(i:number){const next=Math.max(0,Math.min(images.length-1,i));setIndex(next);const el=rail.current;if(el)el.scrollTo({left:next*el.clientWidth,behavior:"smooth"});}
 function goToDesktopPhoto(i:number){go(i);if(thumbnails)return;desktopPhotos.current?.children.item(i)?.scrollIntoView({block:"start",behavior:"smooth"});}
 function photo(img:Image,i:number,kind:"thumb"|"desktop"|"mobile"){
   const thumb=kind==="thumb";
   const sizes=kind==="mobile" ? "100vw" : "(max-width: 900px) 100vw, 68vw";
   return <img src={optimizedImage(img.url,thumb?160:640)}
     srcSet={thumb?undefined:imageSrcSet(img.url,[360,480,640,900,1080])}
     sizes={thumb?undefined:sizes} alt={img.alt||`${name} – ${i+1}`}
     loading={!thumb&&i===0?"eager":"lazy"} decoding="async" draggable={false}
     onError={event=>{const image=event.currentTarget;if(image.getAttribute("src")!==img.url){image.removeAttribute("srcset");image.src=img.url;}}}/>;
 }
 function zoomButton(i:number){
   return onZoom && <ProductImageZoomTarget
     label={`${t("Xem ảnh nét","View high-resolution image")} ${i+1}`}
     onZoom={()=>onZoom(i)}/>;
 }
 if(!images.length)return null;
 return <section className={`pdp-rl-gallery ${desktop?"pdp-rl-desktop":""} ${mobile?"pdp-rl-mobile":""} ${ratio==="NATURAL"?"pdp-rl-natural":ratio==="SQUARE"?"pdp-rl-square":"pdp-rl-portrait"}`} aria-label={t("Thư viện ảnh sản phẩm","Product gallery")}>
 {thumbnails&&<div className="pdp-rl-thumbs">{images.map((img,i)=><button key={i} type="button" aria-label={`${t("Ảnh","Image")} ${i+1}`} aria-pressed={i===current} onClick={()=>goToDesktopPhoto(i)}>{photo(img,i,"thumb")}</button>)}</div>}
 <div className="pdp-rl-frame">
 <div ref={desktopPhotos} className="pdp-rl-desktop-photos">{(thumbnails ? [images[current]] : images).map((img,index)=>{const i=thumbnails?current:index;return <div className="pdp-rl-desktop-photo" style={{position:"relative"}} key={i}>
   <div className="pdp-rl-main-photo">{photo(img,i,"desktop")}</div>
   {zoomButton(i)}
 </div>})}</div>
 <div ref={rail} className="pdp-rl-rail" tabIndex={0} aria-label={t("Vuốt ngang để xem ảnh","Swipe to view images")} onScroll={()=>{const el=rail.current;if(el&&el.clientWidth)setIndex(Math.max(0,Math.min(images.length-1,Math.round(el.scrollLeft/el.clientWidth))));}}>
   {images.map((img,i)=><div key={i} className="pdp-rl-slide" style={{position:"relative"}}>{photo(img,i,"mobile")}{zoomButton(i)}</div>)}
 </div>
 {counter&&<span className="pdp-rl-counter" aria-live="polite">{current+1} | {images.length}</span>}
 <div className="pdp-rl-spin"><ProductSpin360 spin={spin} name={name} compact label={t("Xem sản phẩm 360°","View product in 360°")}/></div></div>
 </section>;
}
