"use client";
import { useRef, useState, useEffect } from "react";
import ProductSpin360, {type Spin360} from "@/components/ProductSpin360";
type Image = {url:string;alt:string};
export default function RLGallery({images,name,desktop,thumbnails,mobile,counter,zoom,ratio,spin,language="vi"}:{language?:"vi"|"en";images:Image[];name:string;desktop:boolean;thumbnails:boolean;mobile:boolean;counter:boolean;zoom:boolean;ratio:string;spin?:Spin360|null}){
 const t=(vi:string,en:string)=>language==="en"?en:vi;
 const [index,setIndex]=useState(0); const rail=useRef<HTMLDivElement>(null); const desktopPhotos=useRef<HTMLDivElement>(null); const dialog=useRef<HTMLDialogElement>(null);
 const [opened,setOpened]=useState(false);
 const current=Math.min(index,Math.max(0,images.length-1));
 function go(i:number){const next=Math.max(0,Math.min(images.length-1,i));setIndex(next);const el=rail.current;if(el)el.scrollTo({left:next*el.clientWidth,behavior:"smooth"});}
 function goToDesktopPhoto(i:number){go(i);if(thumbnails)return;desktopPhotos.current?.children.item(i)?.scrollIntoView({block:"start",behavior:"smooth"});}
 function open(){if(!zoom)return;dialog.current?.showModal();setOpened(true);}
 useEffect(()=>{if(!opened)return;const prev=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=prev;};},[opened]);
 function photo(img:Image,i:number){return <img src={img.url} alt={img.alt||`${name} – ${i+1}`} loading={i===0?"eager":"lazy"} decoding="async" draggable={false}/>;}
 if(!images.length)return null;
 return <section className={`pdp-rl-gallery ${desktop?"pdp-rl-desktop":""} ${mobile?"pdp-rl-mobile":""} ${ratio==="NATURAL"?"pdp-rl-natural":ratio==="SQUARE"?"pdp-rl-square":"pdp-rl-portrait"}`} aria-label={t("Thư viện ảnh sản phẩm","Product gallery")}>
 {thumbnails&&<div className="pdp-rl-thumbs">{images.map((img,i)=><button key={i} type="button" aria-label={`${t("Ảnh","Image")} ${i+1}`} aria-pressed={i===current} onClick={()=>goToDesktopPhoto(i)}>{photo(img,i)}</button>)}</div>}
 <div className="pdp-rl-frame">
 <div ref={desktopPhotos} className="pdp-rl-desktop-photos">{(thumbnails ? [images[current]] : images).map((img,index)=>{const i=thumbnails?current:index;return <div className="pdp-rl-desktop-photo" key={i}>
   {zoom ? <button type="button" className="pdp-rl-main-photo" aria-label={`${t("Phóng to ảnh","Enlarge image")} ${i+1}`} onClick={()=>{setIndex(i);open();}}>{photo(img,i)}</button> : <div className="pdp-rl-main-photo">{photo(img,i)}</div>}
 </div>})}</div>
 <div ref={rail} className="pdp-rl-rail" tabIndex={0} aria-label={t("Vuốt ngang để xem ảnh","Swipe to view images")} onScroll={()=>{const el=rail.current;if(el&&el.clientWidth)setIndex(Math.max(0,Math.min(images.length-1,Math.round(el.scrollLeft/el.clientWidth))));}}>{images.map((img,i)=><button key={i} type="button" className="pdp-rl-slide" aria-label={zoom?`${t("Phóng to ảnh","Enlarge image")} ${i+1}`:`${t("Ảnh","Image")} ${i+1}`} onClick={()=>{setIndex(i);open();}}>{photo(img,i)}</button>)}</div>
 {counter&&<span className="pdp-rl-counter" aria-live="polite">{current+1} | {images.length}</span>}
 <div className="pdp-rl-spin"><ProductSpin360 spin={spin} name={name} label={t("Xem sản phẩm 360°","View product in 360°")}/></div></div>
 <dialog ref={dialog} className="pdp-rl-zoom" onClose={()=>setOpened(false)} onKeyDown={e=>{if(e.key==="ArrowLeft")go(current-1);if(e.key==="ArrowRight")go(current+1);}}><button autoFocus type="button" aria-label={t("Đóng ảnh","Close image")} className="pdp-rl-close" onClick={()=>dialog.current?.close()}>×</button>{opened&&photo(images[current],current)}<div className="pdp-rl-zoom-nav"><button type="button" disabled={current===0} onClick={()=>go(current-1)}>‹</button><span>{current+1} / {images.length}</span><button type="button" disabled={current===images.length-1} onClick={()=>go(current+1)}>›</button></div></dialog>
 </section>;
}
