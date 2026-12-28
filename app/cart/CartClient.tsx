"use client";

import "./cart.css";
import PayPalSandboxCheckout, {paypalSandboxEnabled} from "./PayPalSandboxCheckout";

import { US_STATES, readUsAddress } from "@/lib/us-address";
import { productNameForLanguage } from "@/lib/localized-product-name";
import type { StorefrontLanguage } from "@/lib/storefront-language";
import Link from "next/link";
import { useEffect, useMemo, useState, useRef } from "react";

type CartItem={
  productId:string;variantId:string;slug?:string;name:string;titleVi?:string;titleEn?:string;color:string;size:string;
  price:number;image:string;qty:number;
};
type Settings={
  cartEnabled:boolean;checkoutEnabled:boolean;newCustomerDiscountEnabled:boolean;
  newCustomerDiscountPercent:number;messengerEnabled:boolean;messengerUrl?:string|null;
  zaloEnabled:boolean;zaloUrl?:string|null;
  codEnabled?:boolean;qrEnabled?:boolean;
};

const CART_KEY="the1970_cart";
const ADDRESS_DRAFT_KEY="the1970_checkout_address_v1";
const commerceBase="/api/storefront/commerce";
const colorNames: Record<string,string> = {"đen":"Black","trắng":"White","nâu":"Brown","xám":"Gray","xanh navy":"Navy","xanh than":"Navy","xanh rêu":"Olive","đỏ":"Red","be":"Beige"};
type Translate = (vi:string,en:string)=>string;

type AddressOption={id:string;name:string};
type AddressState={path:string;rows:AddressOption[];loading:boolean;error:string};
const addressCache=new Map<string,AddressOption[]>();
function useAddressList(path:string, enabled:boolean){
  const [attempt,setAttempt]=useState(0);
  const [state,setState]=useState<AddressState>({path:"",rows:[],loading:false,error:""});
  useEffect(()=>{
    if(!enabled||!path)return;
    const cached=addressCache.get(path);
    if(cached){setState({path,rows:cached,loading:false,error:""});return;}
    const controller=new AbortController();
    setState({path,rows:[],loading:true,error:""});
    void (async()=>{
      try{
        const r=await fetch(`${commerceBase}/addresses/${path}`,{signal:controller.signal});
        const data=await r.json().catch(()=>null);
        if(!r.ok||!Array.isArray(data))throw new Error("address");
        const rows:AddressOption[]=data.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string");
        if(!rows.length)throw new Error("empty");
        if(controller.signal.aborted)return;
        addressCache.set(path,rows);
        setState({path,rows,loading:false,error:""});
      }catch{
        if(!controller.signal.aborted)setState({path,rows:[],loading:false,error:"address-unavailable"});
      }
    })();
    return ()=>controller.abort();
  },[path,enabled,attempt]);
  const current:AddressState=enabled&&path?(state.path===path?state:{path,rows:[],loading:true,error:""}):{path:"",rows:[],loading:false,error:""};
  return {...current,retry:()=>{addressCache.delete(path);setAttempt(n=>n+1);}};
}
function foldAddress(value:string){return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").toLowerCase().trim();}
function AddressDropdown({label,value,data,disabled,onChange,t}:{t:Translate;label:string;value:string;data:ReturnType<typeof useAddressList>;disabled:boolean;onChange:(id:string)=>void}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const wrap=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const search=useRef<HTMLInputElement>(null);
  const selected=data.rows.find(x=>x.id===value);
  const filtered=data.rows.filter(x=>foldAddress(x.name).includes(foldAddress(query)));
  useEffect(()=>{if(disabled||data.loading||data.error){setOpen(false);setQuery("");}},[disabled,data.loading,data.error]);
  useEffect(()=>{
    if(!open)return;
    // iOS Safari may blur the search field before delivering a tap's click.
    // Do not close on blur, or the option disappears before it can be selected.
    if(window.matchMedia("(pointer: fine)").matches)search.current?.focus();
    const closeOutside=(event:Event)=>{
      const target=event.target;
      if(target instanceof Node&&!wrap.current?.contains(target))setOpen(false);
    };
    const closeOnFocusOutside=(event:FocusEvent)=>{
      if(event.target!==document.body&&event.target!==document.documentElement)closeOutside(event);
    };
    document.addEventListener("pointerdown",closeOutside);
    document.addEventListener("focusin",closeOnFocusOutside);
    return ()=>{
      document.removeEventListener("pointerdown",closeOutside);
      document.removeEventListener("focusin",closeOnFocusOutside);
    };
  },[open]);
  function choose(id:string){onChange(id);setOpen(false);setQuery("");trigger.current?.focus({preventScroll:true});}
  return <div className="web-address-dropdown" ref={wrap} onKeyDown={e=>{if(e.key==="Escape"&&open){e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
    <button ref={trigger} type="button" className="web-address-trigger" aria-label={label} aria-expanded={open} disabled={disabled||data.loading||!!data.error||!data.rows.length} onClick={()=>{setQuery("");setOpen(v=>!v);}}>
      <span className={selected?"":"web-address-placeholder"}>{selected?.name||(data.loading?t("Đang tải…","Loading…"):`${t("Chọn","Select")} ${label.toLowerCase()}`)}</span><span aria-hidden="true">▾</span>
    </button>
    {data.error&&!disabled?<div className="web-address-error" role="alert">{t("Chưa tải được địa chỉ. Vui lòng thử lại.","Addresses could not be loaded. Please try again.")} <button type="button" onClick={data.retry}>{t("Thử lại","Try again")}</button></div>:null}
    {open&&!disabled&&!data.loading&&!data.error?<div className="web-address-menu">
      <input ref={search} aria-label={`${t("Tìm","Search")} ${label.toLowerCase()}`} placeholder={t("Gõ để tìm nhanh…","Type to search…")} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&filtered.length===1){e.preventDefault();choose(filtered[0].id);}else if(e.key==="ArrowDown"){e.preventDefault();wrap.current?.querySelector<HTMLButtonElement>(".web-address-option")?.focus();}}}/>
      <div className="web-address-options" role="group" aria-label={label}>
        {filtered.length?filtered.map(x=><button key={x.id} type="button" className={`web-address-option${x.id===value?" is-selected":""}`} onClick={()=>choose(x.id)} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const next=e.key==="ArrowDown"?e.currentTarget.nextElementSibling:e.currentTarget.previousElementSibling;if(next instanceof HTMLButtonElement)next.focus();else if(e.key==="ArrowUp")search.current?.focus();}}}>{x.name}{x.id===value?<span aria-hidden="true">✓</span>:null}</button>):<p>{t("Không tìm thấy địa chỉ.","No addresses found.")}</p>}
      </div>
    </div>:null}
  </div>;
}

export default function CartClient({language}:{language:StorefrontLanguage}){
  const english=language==="en";
  const t:Translate=(vi,en)=>english?en:vi;
  const money=(value:number,currency:"USD"|"VND"="VND")=>new Intl.NumberFormat(english?"en-US":"vi-VN",{style:"currency",currency,maximumFractionDigits:currency==="USD"?2:0}).format(value);
  const [country,setCountry]=useState<"VN"|"US">("VN");
  const [sandboxMode,setSandboxMode]=useState(false);
  useEffect(()=>{if(paypalSandboxEnabled()){setSandboxMode(true);setCountry("US");}},[]);
  const [usFields,setUsFields]=useState({city:"",state:"",postalCode:""});
  const us=country==="US";
  const usAddress=readUsAddress(usFields);
  const [usQuote,setUsQuote]=useState<{key:string;subtotal:number;items:{variantId:string;unitPrice:number}[]}|null>(null);
  const [usQuoteStatus,setUsQuoteStatus]=useState<"idle"|"loading"|"error">("idle");
  const [items,setItems]=useState<CartItem[]>([]);
  const quoteKey=JSON.stringify({items:items.map(({variantId,qty})=>({variantId,qty}))});
  const currentQuote=us && usQuote?.key===quoteKey?usQuote:null;
  function refreshUsQuote(){setUsQuote(null);setQuoteAttempt(attempt=>attempt+1);}
  const [quoteAttempt,setQuoteAttempt]=useState(0);
  useEffect(()=>{
    if(!us || !items.length || paypalSandboxEnabled())return;
    const controller=new AbortController();
    setUsQuoteStatus("loading");
    void fetch(`${commerceBase}/quote/us`,{method:"POST",headers:{"Content-Type":"application/json"},body:quoteKey,signal:controller.signal})
      .then(async response=>{
        const value=await response.json();
        if(!response.ok || value.currency!=="USD" || typeof value.subtotal!=="number" || !Array.isArray(value.items))throw new Error("quote");
        if(!controller.signal.aborted){setUsQuote({key:quoteKey,subtotal:value.subtotal,items:value.items});setUsQuoteStatus("idle");}
      }).catch(()=>{if(!controller.signal.aborted)setUsQuoteStatus("error");});
    return ()=>controller.abort();
  },[us,quoteKey,items.length,quoteAttempt]);
  const [settings,setSettings]=useState<Settings|null>(null);
  const [settingsLoading,setSettingsLoading]=useState(true);
  const [settingsError,setSettingsError]=useState("");
  const [settingsAttempt,setSettingsAttempt]=useState(0);
  const [form,setForm]=useState({fullName:"",phone:"",email:"",addressLine1:"",addressLine2:"",note:""});
  const [accountName,setAccountName]=useState("");
  const [hydrated,setHydrated]=useState(false);
  const [provinceId,setProvinceId]=useState("");
  const [districtId,setDistrictId]=useState("");
  const [wardCode,setWardCode]=useState("");
  const provinces=useAddressList("provinces", Boolean(settings?.cartEnabled)&&!us);
  const districts=useAddressList(provinceId ? `districts?provinceId=${encodeURIComponent(provinceId)}` : "", Boolean(settings?.cartEnabled)&&!us);
  const wards=useAddressList(provinceId && districtId ? `wards?provinceId=${encodeURIComponent(provinceId)}&districtId=${encodeURIComponent(districtId)}` : "", Boolean(settings?.cartEnabled)&&!us);
  const [paymentMethod,setPaymentMethod]=useState<"COD"|"VIETQR">("COD");
  const [order,setOrder]=useState<any>(null);
  const [paymentCheckError,setPaymentCheckError]=useState("");
  const [paymentRetry,setPaymentRetry]=useState(false);
  const [paymentAttempt,setPaymentAttempt]=useState(0);
  const codEnabled=settings?.codEnabled!==false;
  const qrEnabled=settings?.qrEnabled===true;
  useEffect(()=>{if(!codEnabled&&qrEnabled)setPaymentMethod("VIETQR");else if(!qrEnabled&&codEnabled)setPaymentMethod("COD");},[codEnabled,qrEnabled]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    try{const x=JSON.parse(localStorage.getItem(CART_KEY)||"[]");setItems(Array.isArray(x)?x:[]);if(!x.length){const saved=sessionStorage.getItem("the1970_web_qr_receipt");if(saved)setOrder(JSON.parse(saved));}}catch{}
    try{
      const saved=JSON.parse(sessionStorage.getItem(ADDRESS_DRAFT_KEY)||"null");
      if(saved&&typeof saved.provinceId==="string"){
        setProvinceId(saved.provinceId);
        setDistrictId(saved.provinceId&&typeof saved.districtId==="string"?saved.districtId:"");
        setWardCode(saved.provinceId&&saved.districtId&&typeof saved.wardCode==="string"?saved.wardCode:"");
      }
    }catch{}
    setHydrated(true);
  },[]);

  useEffect(()=>{const controller=new AbortController();void fetch("/api/customer/me",{cache:"no-store",signal:controller.signal}).then(async r=>{if(!r.ok)return;const u=await r.json();if(controller.signal.aborted||!u?.id)return;setAccountName(String(u.fullName||u.phone||""));setForm(v=>({...v,fullName:v.fullName||u.fullName||"",phone:v.phone||u.phone||"",email:v.email||u.email||""}));}).catch(()=>{});return()=>controller.abort();},[]);
  useEffect(()=>{
    if(!hydrated)return;
    try{
      if(order||!items.length||!provinceId)sessionStorage.removeItem(ADDRESS_DRAFT_KEY);
      else sessionStorage.setItem(ADDRESS_DRAFT_KEY,JSON.stringify({provinceId,districtId,wardCode}));
    }catch{}
  },[hydrated,order,items.length,provinceId,districtId,wardCode]);

  useEffect(()=>{
    const controller=new AbortController();
    setSettingsLoading(true);setSettingsError("");setSettings(null);
    void (async()=>{
      try {
        const r=await fetch("/api/storefront/settings?market=VN",{cache:"no-store",signal:controller.signal});
        const j=await r.json().catch(()=>null);
        const data=j?.data??j;
        if(!r.ok || typeof data?.cartEnabled!=="boolean" || typeof data?.checkoutEnabled!=="boolean")throw new Error(`HTTP ${r.status}`);
        if(!controller.signal.aborted)setSettings(data);
      }catch{
        if(!controller.signal.aborted)setSettingsError(t("Chưa kết nối được máy chủ để tải cài đặt giỏ hàng.","Could not load cart settings."));
      }finally{
        if(!controller.signal.aborted)setSettingsLoading(false);
      }
    })();
    return ()=>controller.abort();
  },[settingsAttempt,language]);

  useEffect(()=>{if(!hydrated)return;localStorage.setItem(CART_KEY,JSON.stringify(items));window.dispatchEvent(new Event("the1970-cart-updated"))},[items,hydrated]);

  const subtotal=useMemo(()=>items.reduce((s,x)=>s+Number(x.price||0)*Number(x.qty||0),0),[items]);

  async function checkout(){
    if(paypalSandboxEnabled())return;
    if(busy || !items.length || (us?!currentQuote:!settings?.cartEnabled || !settings.checkoutEnabled)) return;
    if(!us&&((paymentMethod==="COD"&&!codEnabled)||(paymentMethod==="VIETQR"&&!qrEnabled))) return setError(t("Chưa có phương thức thanh toán phù hợp.","No suitable payment method is available."));
    if(!form.fullName.trim() || !form.phone.trim() || !form.addressLine1.trim()) return setError(t("Vui lòng nhập họ tên, số điện thoại và địa chỉ nhận hàng.","Enter your full name, phone number, and delivery address."));
    const province=provinces.rows.find(x=>x.id===provinceId);
    const district=districts.rows.find(x=>x.id===districtId);
    const ward=wards.rows.find(x=>x.id===wardCode);
    if(us&&!usAddress)return setError(t("Nhập thành phố, bang và mã ZIP hợp lệ.","Enter a valid city, state, and ZIP code."));
    if(!us&&(!province || !district || !ward)) return setError(t("Vui lòng chọn đủ tỉnh / thành, quận / huyện và phường / xã.","Select a province or city, district, and ward or commune."));
    try{
      setBusy(true);setError("");
      const r=await fetch(`${commerceBase}/orders`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...form,...(us?{...usAddress,country:"US",market:"INTERNATIONAL",paymentMethod:"COD",expectedSubtotal:currentQuote?.subtotal}:{country:"VN",province:province?.name,district:district?.name,ward:ward?.name,provinceId,districtId,wardCode,market:"VN",paymentMethod}),items:items.map(x=>({variantId:x.variantId,qty:x.qty}))})
      });
      const j=await r.json().catch(()=>null);if(!r.ok){
        if(r.status>=500)throw new Error(t("Chưa xác nhận được đơn. Liên hệ shop trước khi đặt lại.","Order status could not be confirmed. Contact us before placing another order."));
        throw new Error(english?"":j?.message||"");
      }
      setOrder(j);try{if(j?.paymentMethod==="VIETQR"&&(j.transfer||j.payos))sessionStorage.setItem("the1970_web_qr_receipt",JSON.stringify(j));else sessionStorage.removeItem("the1970_web_qr_receipt");}catch{}localStorage.removeItem(CART_KEY);window.dispatchEvent(new Event("the1970-cart-updated"));setItems([]);
    }catch(e){setError(e instanceof Error&&e.message?e.message:t("Không tạo được đơn. Kiểm tra thông tin hoặc liên hệ shop nếu chưa rõ trạng thái.","Could not place your order. Check your details or contact us if the order status is unclear."))}finally{setBusy(false)}
  }

  const payosCode=order?.payos?.code;
  const payosToken=order?.payos?.token;
  const payosState=order?.payos?.state;
  useEffect(()=>{
    if(paypalSandboxEnabled()||!payosCode||!payosToken||payosState==="PAID")return;
    let stopped=false;let timer:ReturnType<typeof setTimeout>|undefined;
    const controller=new AbortController();
    async function check(){
      try{
        const r=await fetch(`${commerceBase}/payos/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:payosCode,token:payosToken}),cache:"no-store",signal:controller.signal});
        const data=await r.json();if(!r.ok||!data?.state)throw new Error("status");
        if(stopped)return;
        setPaymentCheckError("");
        setOrder((old:any)=>old?.payos?.code===payosCode&&(old.payos.state!=="PAID"||data.state==="PAID"||data.state==="REVIEW")?{...old,transfer:data.transfer||old.transfer,payos:{...old.payos,...data}}:old);
        if(data.state==="PAID")return;
      }catch{if(!stopped)setPaymentCheckError(t("Chưa kiểm tra được giao dịch. Hệ thống sẽ tự thử lại.","Could not check the payment. We’ll try again automatically."));}
      if(!stopped)timer=setTimeout(check,5000);
    }
    void check();
    return()=>{stopped=true;controller.abort();if(timer)clearTimeout(timer);};
  },[payosCode,payosToken,payosState,paymentAttempt,language]);
  useEffect(()=>{if(order?.payos)try{sessionStorage.setItem("the1970_web_qr_receipt",JSON.stringify(order));}catch{}},[order]);
  async function retryPayment(){
    if(paymentRetry||!payosCode||!payosToken)return;
    setPaymentRetry(true);setPaymentCheckError("");
    try{
      const r=await fetch(`${commerceBase}/payos/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:payosCode,token:payosToken,retry:true}),cache:"no-store"});
      const data=await r.json();if(!r.ok||!data?.state)throw new Error("status");
      setOrder((old:any)=>old?.payos?.code===payosCode&&(old.payos.state!=="PAID"||data.state==="PAID"||data.state==="REVIEW")?{...old,transfer:data.transfer||old.transfer,payos:{...old.payos,...data}}:old);
    }catch{setPaymentCheckError(t("Chưa lấy được mã thanh toán. Không đặt lại đơn; vui lòng thử lại hoặc liên hệ shop.","Could not retrieve the payment code. Your order is already saved. Please retry or contact us."));}
    finally{setPaymentRetry(false);setPaymentAttempt(v=>v+1);}
  }

  if(!sandboxMode && !order && !us && settings && !settings.cartEnabled && !items.length){
    return <main className="web-cart-shell"><h1>{t("Giỏ hàng đang tắt","Shopping bag unavailable")}</h1><Link href="/">{t("Quay lại trang chủ","Back to home")}</Link></main>
  }

  if(order && !sandboxMode){
    return <main className="web-cart-shell">
      <div className="web-order-success">
        <div className="web-cart-kicker">THE 1970</div>
        <h1>{t("Đã tạo đơn","Order placed")} {order.orderCode}</h1>
        <p>{t("Tổng thanh toán:","Order total:")} <strong>{money(order.finalAmount,order.currency==="USD"?"USD":"VND")}</strong></p>
        {order.payos ? <section className="web-qr-payment" aria-live="polite">
          {payosState==="PAID"?<><h2 style={{color:"#267343"}}>{t("✓ Thanh toán thành công","✓ Payment confirmed")}</h2><p>{t("THE 1970 đã xác nhận nhận đủ","THE 1970 has received the full payment of")} {money(order.finalAmount,order.currency==="USD"?"USD":"VND")}{t(". Đơn hàng đang được xử lý.",". Your order is being processed.")}</p></>:payosState==="REVIEW"||payosState==="CLOSED"||payosState==="PARTIAL"?<><h2>{payosState==="PARTIAL"?t("Đã nhận một phần thanh toán","Partial payment received"):payosState==="CLOSED"?t("Yêu cầu thanh toán đã đóng hoặc hết hạn","Payment request closed or expired"):t("Cần kiểm tra thanh toán","Payment needs review")}</h2><p>{t("Đã ghi nhận qua payOS:","Amount recorded by payOS:")} {money(Number(order.payos.amountPaid||0))}{t(". Vui lòng liên hệ shop để xác nhận, không chuyển khoản thêm khi chưa được hướng dẫn.",". Please contact us to confirm before sending any additional payment.")}</p></>:<>
            <h2>{t("Đang chờ thanh toán","Awaiting payment")}</h2>
            {order.transfer?.qrUrl?<><img src={order.transfer.qrUrl} alt={t("Mã VietQR payOS","payOS VietQR code")} width={240} height={240}/><dl><dt>{t("Chủ tài khoản","Account holder")}</dt><dd>{order.transfer.accountName}</dd><dt>{t("Số tài khoản","Account number")}</dt><dd>{order.transfer.accountNumber}</dd><dt>{t("Số tiền","Amount")}</dt><dd>{money(order.transfer.amount)}</dd><dt>{t("Nội dung","Payment reference")}</dt><dd>{order.transfer.transferNote}</dd></dl></>:null}
            {order.payos.checkoutUrl?<a href={order.payos.checkoutUrl}>{t("Mở trang thanh toán payOS","Open payOS checkout")}</a>:<><p>{t("Chưa lấy được QR. Đơn đã được lưu, không cần đặt lại.","QR code unavailable. Your order is already saved.")}</p><button type="button" className="web-checkout-btn" disabled={paymentRetry} onClick={()=>void retryPayment()}>{paymentRetry?t("Đang xử lý…","Processing…"):t("Thử lấy mã thanh toán","Retry payment code")}</button></>}
            <p className="web-cart-note">{t("Website tự kiểm tra giao dịch. Vui lòng giữ trang này sau khi chuyển khoản.","Keep this page open after the transfer so we can check the payment automatically.")}</p>
          </>}
          {payosState!=="PAID"&&paymentCheckError?<p className="web-cart-note">{paymentCheckError}</p>:null}
        </section>:order.paymentMethod==="VIETQR" && order.transfer ? <section className="web-qr-payment">
          <h2>{t("Quét mã để chuyển khoản","Scan to pay by bank transfer")}</h2>
          <img src={order.transfer.qrUrl} alt={t("Mã VietQR chuyển khoản","VietQR bank transfer code")} width={240} height={240} referrerPolicy="no-referrer"/>
          <dl><dt>{t("Ngân hàng","Bank")}</dt><dd>{order.transfer.bankName}</dd><dt>{t("Chủ tài khoản","Account holder")}</dt><dd>{order.transfer.accountName}</dd><dt>{t("Số tài khoản","Account number")}</dt><dd>{order.transfer.accountNumber}</dd><dt>{t("Số tiền","Amount")}</dt><dd>{money(order.transfer.amount)}</dd><dt>{t("Nội dung","Payment reference")}</dt><dd>{order.transfer.transferNote}</dd></dl>
          <p className="web-cart-note">{t("Đơn đang chờ xác nhận thanh toán. Nếu không quét được mã, chuyển khoản theo thông tin trên. Giữ lại mã đơn; shop sẽ xác nhận sau khi nhận đủ tiền.","Your order is awaiting payment confirmation. If you can’t scan the code, use the bank details above. Keep your order number. We’ll confirm once payment is received in full.")}</p>
        </section>:<p>{t("Thanh toán khi nhận hàng (COD).","Pay on delivery (COD).")}</p>}
        {accountName?<p><Link href="/account/orders">{t("Xem lịch sử đơn hàng","View order history")}</Link></p>:null}
        <h2>{t("Nhắn tin cho shop","Contact us")}</h2>
        <div className="web-message-buttons">
          {order.messengerUrl?<a href={order.messengerUrl} target="_blank" rel="noreferrer">Messenger</a>:null}
          {order.zaloUrl?<a href={order.zaloUrl} target="_blank" rel="noreferrer">Zalo</a>:null}
        </div>
        <Link href="/" className="web-checkout-btn" onClick={()=>{try{sessionStorage.removeItem("the1970_web_qr_receipt");}catch{}}}>{t("Tiếp tục mua sắm","Continue shopping")}</Link>
        <p className="web-cart-note">{t("Thiết bị của khách cần đăng nhập Messenger/Zalo để tiếp tục cuộc trò chuyện.","Sign in to Messenger or Zalo on your device to continue the conversation.")}</p>
      </div>
    </main>
  }

  return <main className="web-cart-shell">
    <div className="web-cart-head"><div className="web-cart-kicker">THE 1970</div><h1>{t("Giỏ hàng","Shopping bag")}</h1></div>
    <div className="web-cart-grid">
      <section>
        {items.length?items.map((x,i)=><article className="web-cart-item" key={`${x.variantId}-${i}`}>
          <img src={x.image||"/placeholder.svg"} alt={x.name}/>
          <div><Link href={x.slug?`/products/${x.slug}`:"#"}>{productNameForLanguage(x,language)}</Link><p>{english?(colorNames[x.color?.trim().toLowerCase()]??x.color):x.color} / {x.size}</p>
          <div className="web-cart-qty"><button onClick={()=>setItems(v=>v.map((a,j)=>j===i?{...a,qty:Math.max(1,a.qty-1)}:a))}>−</button><span>{x.qty}</span><button onClick={()=>setItems(v=>v.map((a,j)=>j===i?{...a,qty:a.qty+1}:a))}>+</button></div>
          <button className="web-remove" onClick={()=>setItems(v=>v.filter((_,j)=>j!==i))}>{t("Xóa","Remove")}</button></div>
          <strong>{sandboxMode?money(x.qty,"USD"):us?(currentQuote?money((currentQuote.items.find(item=>item.variantId===x.variantId)?.unitPrice??0)*x.qty,"USD"):"—"):money(x.price*x.qty)}</strong>
        </article>):<p>{t("Chưa có sản phẩm trong giỏ.","Your bag is empty.")}</p>}
      </section>

      <aside className="web-checkout">
        {sandboxMode?<><h2>{t("Thử thanh toán PayPal","Test PayPal payment")}</h2><PayPalSandboxCheckout items={items.map(({variantId,qty})=>({variantId,qty}))} english={english}/></>:<>
        <h2>{t("Thông tin nhận hàng","Delivery information")}</h2>
        <p className="web-cart-note">{accountName?<>{t("Đặt hàng với tài khoản","Ordering as")} <strong>{accountName}</strong> · <Link href="/account">{t("Tài khoản","My account")}</Link></>:<>{t("Đã có tài khoản?","Already have an account?")} <Link href="/account/login?next=cart">{t("Đăng nhập","Sign in")}</Link> {t("để lưu đơn vào lịch sử mua hàng.","to save your order to your purchase history.")}</>}</p>
        <div className="web-address-fields">
          <label>{t("Quốc gia nhận hàng","Delivery country")}
            <select disabled={busy} value={country} onChange={event=>{setCountry(event.target.value as "VN"|"US");setUsQuote(null);setError("");}}>
              <option value="VN">{t("Việt Nam","Vietnam")}</option>
              <option value="US">{t("Hoa Kỳ","United States")}</option>
            </select>
          </label>
          <input aria-label={t("Họ và tên","Full name")} autoComplete="name" value={form.fullName} onChange={e=>setForm(v=>({...v,fullName:e.target.value}))} placeholder={t("Họ và tên","Full name")} disabled={busy}/>
          <input aria-label={t("Số điện thoại","Phone number")} type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm(v=>({...v,phone:e.target.value}))} placeholder={t("Số điện thoại","Phone number")} disabled={busy}/>
          <input aria-label="Email" type="email" autoComplete="email" value={form.email} onChange={e=>setForm(v=>({...v,email:e.target.value}))} placeholder={t("Email (không bắt buộc)","Email (optional)")} disabled={busy}/>
          {!us&&<>
          <AddressDropdown t={t} label={t("Tỉnh / Thành phố","Province / city")} value={provinceId} data={provinces} disabled={busy} onChange={id=>{if(id===provinceId)return;setProvinceId(id);setDistrictId("");setWardCode("");setError("");}}/>
          <AddressDropdown t={t} label={t("Quận / Huyện","District")} value={districtId} data={districts} disabled={busy||!provinceId} onChange={id=>{if(id===districtId)return;setDistrictId(id);setWardCode("");setError("");}}/>
          <AddressDropdown t={t} label={t("Phường / Xã","Ward / commune")} value={wardCode} data={wards} disabled={busy||!districtId} onChange={id=>{setWardCode(id);setError("");}}/>
          </>}
          <input aria-label={t("Địa chỉ cụ thể","Street address")} autoComplete="address-line1" value={form.addressLine1} onChange={e=>setForm(v=>({...v,addressLine1:e.target.value}))} placeholder={us?t("Số nhà và tên đường","Street address"):t("Số nhà, tên đường, thôn, xóm","House number and street or village")} disabled={busy}/>
          <input aria-label={t("Địa chỉ bổ sung","Address line 2")} autoComplete="address-line2" value={form.addressLine2} onChange={e=>setForm(v=>({...v,addressLine2:e.target.value}))} placeholder={us?t("Căn hộ / Suite (nếu có)","Apartment / suite (optional)"):t("Địa chỉ bổ sung (nếu có)","Address line 2 (optional)")} disabled={busy}/>
          {us&&<>
            <input autoComplete="address-level2" value={usFields.city} onChange={event=>setUsFields(value=>({...value,city:event.target.value}))} placeholder={t("Thành phố","City")} aria-label={t("Thành phố","City")} disabled={busy}/>
            <select autoComplete="address-level1" value={usFields.state} onChange={event=>setUsFields(value=>({...value,state:event.target.value}))} aria-label={t("Bang","State")} disabled={busy}>
              <option value="">{t("Chọn bang","Select state")}</option>
              {Object.entries(US_STATES).map(([code,name])=><option key={code} value={code}>{name}</option>)}
            </select>
            <input autoComplete="postal-code" inputMode="numeric" maxLength={10} value={usFields.postalCode} onChange={event=>setUsFields(value=>({...value,postalCode:event.target.value}))} placeholder={t("Mã ZIP","ZIP code")} aria-label={t("Mã ZIP","ZIP code")} disabled={busy}/>
          </>}
          <textarea aria-label={t("Ghi chú giao hàng","Delivery notes")} rows={2} value={form.note} onChange={e=>setForm(v=>({...v,note:e.target.value}))} placeholder={t("Ghi chú giao hàng","Delivery notes")} disabled={busy}/>
        </div>
        {!us&&settings?.checkoutEnabled?<fieldset className="web-payment-methods" disabled={busy}>
          <legend>{t("Phương thức thanh toán","Payment method")}</legend>
          {codEnabled?<label><input type="radio" name="webPayment" checked={paymentMethod==="COD"} onChange={()=>setPaymentMethod("COD")}/><span><strong>{t("Thanh toán khi nhận hàng (COD)","Cash on delivery (COD)")}</strong><small>{t("Trả tiền khi nhận sản phẩm.","Pay when your order arrives.")}</small></span></label>:null}
          {qrEnabled?<label><input type="radio" name="webPayment" checked={paymentMethod==="VIETQR"} onChange={()=>setPaymentMethod("VIETQR")}/><span><strong>{t("Chuyển khoản ngân hàng (VietQR)","Bank transfer (VietQR)")}</strong><small>{t("Nhận mã QR và thông tin chuyển khoản sau khi đặt hàng.","Get a QR code and bank details after placing your order.")}</small></span></label>:null}
          {!codEnabled&&!qrEnabled?<p>{t("Chưa có phương thức thanh toán khả dụng. Vui lòng liên hệ shop.","No payment methods are available. Please contact us.")}</p>:null}
        </fieldset>:null}
        <div className="web-summary"><span>{t("Tạm tính","Subtotal")}</span><strong>{us?(currentQuote?money(currentQuote.subtotal,"USD"):"—"):money(subtotal)}</strong></div>
        {error?<div className="web-cart-error">{error}</div>:null}
        {us ? <>
          {items.length>0&&usQuoteStatus==="loading"&&<p role="status">{t("Đang tải giá USD…","Loading USD prices…")}</p>}
          {usQuoteStatus==="error"&&<p role="status">{t("Chưa có giá USD hoặc chưa mở đặt hàng Mỹ cho giỏ này.","US pricing or checkout is unavailable for this bag.")} <button type="button" onClick={refreshUsQuote}>{t("Thử lại","Try again")}</button></p>}
          {currentQuote&&<><p className="web-cart-note">{t("Thanh toán khi nhận hàng (COD).","Cash on delivery (COD).")}</p>
            <button type="button" className="web-checkout-btn" disabled={busy||!usAddress} onClick={()=>void checkout()}>{busy?t("Đang xử lý…","Processing…"):t("Đặt hàng","Place order")}</button></>}
        </>:settingsLoading?<p className="web-cart-note" role="status">{t("Đang tải cài đặt giỏ hàng…","Loading cart settings…")}</p>:settingsError?<div className="web-cart-error" role="alert">{settingsError} <button type="button" onClick={()=>setSettingsAttempt(v=>v+1)}>{t("Thử lại","Try again")}</button></div>:settings?.checkoutEnabled?<button className="web-checkout-btn" disabled={busy||!hydrated||!items.length||!provinceId||!districtId||!wardCode||(paymentMethod==="COD"?!codEnabled:!qrEnabled)} onClick={()=>void checkout()}>{busy?t("Đang xử lý...","Processing…"):paymentMethod==="VIETQR"?t("Đặt hàng & nhận QR","Place order and get QR code"):t("Đặt hàng","Place order")}</button>:settings?.checkoutEnabled===false?<p className="web-cart-note">{t("Checkout hiện đang tắt trong Cài đặt website.","Checkout is currently unavailable.")}</p>:null}
        </>}
      </aside>
    </div>
  </main>
}
