"use client";
import {useEffect,useState,type CSSProperties} from "react";
import {footerLinks,normalizeProductBottom,normalizeDetailConfig,type ProductDetailBottom} from "@/lib/product-detail-presets";
import type {StorefrontLanguage} from "@/lib/storefront-language";
import FooterNewsletter from "./FooterNewsletter";
import "./site-footer.css";
export default function SiteFooter({publishedBottom,language}:{publishedBottom:ProductDetailBottom;language:StorefrontLanguage}){
  const [preview,setPreview]=useState<ProductDetailBottom|null>(null);
  useEffect(()=>{
    if(window.parent===window)return;
    const query=new URLSearchParams(window.location.search);
    if(!query.has("pdpPreview")&&!query.has("cmsPreview"))return;
    const allowed=new Set(["https://operations.the1970.co"]);
    if(["localhost","127.0.0.1"].includes(window.location.hostname)){allowed.add("http://localhost:3000");allowed.add("http://127.0.0.1:3000");}
    function receive(e:MessageEvent){if(e.source!==window.parent||!allowed.has(e.origin))return;if(e.data?.type==="THE1970_PDP_PREVIEW"&&e.data.bottom)setPreview(normalizeProductBottom(e.data.bottom));if(e.data?.type==="THE1970_HOMEPAGE_PREVIEW_CONFIG"&&e.data.config?.productDetailConfig)setPreview(normalizeDetailConfig(e.data.config.productDetailConfig).bottom);}
    window.addEventListener("message",receive);return()=>window.removeEventListener("message",receive);
  },[]);
  const bottom=preview??publishedBottom;const t=(vi:string,en:string)=>language==="en"?en:vi;
  return (
          <footer className="pdp-detailed-footer" style={{color:bottom.footerTextColor,backgroundImage:bottom.footerBackgroundUrl?`url(${JSON.stringify(bottom.footerBackgroundUrl)})`:undefined,backgroundSize:"cover",backgroundPosition:`${bottom.footerBackgroundX}% ${bottom.footerBackgroundY}%`,fontFamily:bottom.footerFont,"--footer-font-size":`${bottom.footerFontSize}px`,"--footer-title-size":`${bottom.footerTitleSize}px`} as CSSProperties}>
            <div className="pdp-footer-columns">
              {bottom.footerColumns.map((column,index)=><section key={index}>
                <h2>{t(column.titleVi,column.titleEn||column.titleVi)}</h2>
                {footerLinks(column.links).map((link,index)=>link.href?<a key={index} href={link.href}
                  onClick={()=>{if(link.href==="#pdp-shipping"){const node=document.getElementById("pdp-shipping");if(node instanceof HTMLDetailsElement)node.open=true;}}}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</a>:<span className="pdp-footer-text" key={index}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</span>)}
              </section>)}
              <section>{bottom.newsletterEnabled?<FooterNewsletter language={language}/>:<h2>THE 1970</h2>}<p>{t(bottom.footerNoteVi,bottom.footerNoteEn)}</p>
                {bottom.contactUrl&&<a className="pdp-footer-contact" href={bottom.contactUrl}>{t("Liên hệ với chúng tôi","Contact us")} →</a>}
              </section>
            </div>
            {bottom.socialLinks&&<nav className="pdp-footer-social" aria-label={t("Mạng xã hội","Social media")}>
              {footerLinks(bottom.socialLinks).map((link,index)=>link.href?<a key={index} href={link.href}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</a>:<span className="pdp-footer-text" key={index}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</span>)}
            </nav>}
            <div className="pdp-footer-legal">
              {footerLinks(bottom.legalLinks).map((link,index)=>link.href?<a key={index} href={link.href}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</a>:<span className="pdp-footer-text" key={index}>{link.icon&&<span aria-hidden="true" style={{marginInlineEnd:8}}>{link.icon}</span>}{t(link.vi,link.en||link.vi)}</span>)}
              <p>{bottom.copyright}</p>
            </div>
          </footer>
  );
}
