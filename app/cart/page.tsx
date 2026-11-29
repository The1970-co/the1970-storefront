"use client";

import "./cart.css";

import Link from "next/link";
import { useEffect, useMemo, useState, useRef } from "react";

type CartItem={
  productId:string;variantId:string;slug?:string;name:string;color:string;size:string;
  price:number;image:string;qty:number;
};
type Settings={
  cartEnabled:boolean;checkoutEnabled:boolean;newCustomerDiscountEnabled:boolean;
  newCustomerDiscountPercent:number;messengerEnabled:boolean;messengerUrl?:string|null;
  zaloEnabled:boolean;zaloUrl?:string|null;
};

const CART_KEY="the1970_cart";
const commerceBase="/api/storefront/commerce";
const money=(v:number)=>new Intl.NumberFormat("vi-VN").format(v)+"đ";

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
        if(!controller.signal.aborted)setState({path,rows:[],loading:false,error:"Chưa tải được địa chỉ. Vui lòng thử lại."});
      }
    })();
    return ()=>controller.abort();
  },[path,enabled,attempt]);
  const current:AddressState=enabled&&path?(state.path===path?state:{path,rows:[],loading:true,error:""}):{path:"",rows:[],loading:false,error:""};
  return {...current,retry:()=>{addressCache.delete(path);setAttempt(n=>n+1);}};
}
function foldAddress(value:string){return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").toLowerCase().trim();}
function AddressDropdown({label,value,data,disabled,onChange}:{label:string;value:string;data:ReturnType<typeof useAddressList>;disabled:boolean;onChange:(id:string)=>void}){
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
    search.current?.focus();
    const close=(event:PointerEvent)=>{if(!wrap.current?.contains(event.target as Node))setOpen(false);};
    document.addEventListener("pointerdown",close);
    return ()=>document.removeEventListener("pointerdown",close);
  },[open]);
  function choose(id:string){onChange(id);setOpen(false);setQuery("");trigger.current?.focus();}
  return <div className="web-address-dropdown" ref={wrap} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setOpen(false);}} onKeyDown={e=>{if(e.key==="Escape"&&open){e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
    <button ref={trigger} type="button" className="web-address-trigger" aria-label={label} aria-expanded={open} disabled={disabled||data.loading||!!data.error||!data.rows.length} onClick={()=>{setQuery("");setOpen(v=>!v);}}>
      <span className={selected?"":"web-address-placeholder"}>{selected?.name||(data.loading?"Đang tải…":`Chọn ${label.toLowerCase()}`)}</span><span aria-hidden="true">▾</span>
    </button>
    {data.error&&!disabled?<div className="web-address-error" role="alert">{data.error} <button type="button" onClick={data.retry}>Thử lại</button></div>:null}
    {open&&!disabled&&!data.loading&&!data.error?<div className="web-address-menu">
      <input ref={search} aria-label={`Tìm ${label}`} placeholder="Gõ để tìm nhanh…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&filtered.length===1){e.preventDefault();choose(filtered[0].id);}else if(e.key==="ArrowDown"){e.preventDefault();wrap.current?.querySelector<HTMLButtonElement>(".web-address-option")?.focus();}}}/>
      <div className="web-address-options" role="group" aria-label={label}>
        {filtered.length?filtered.map(x=><button key={x.id} type="button" className={`web-address-option${x.id===value?" is-selected":""}`} onClick={()=>choose(x.id)} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const next=e.key==="ArrowDown"?e.currentTarget.nextElementSibling:e.currentTarget.previousElementSibling;if(next instanceof HTMLButtonElement)next.focus();else if(e.key==="ArrowUp")search.current?.focus();}}}>{x.name}{x.id===value?<span aria-hidden="true">✓</span>:null}</button>):<p>Không tìm thấy địa chỉ.</p>}
      </div>
    </div>:null}
  </div>;
}

export default function CartPage(){
  const [items,setItems]=useState<CartItem[]>([]);
  const [settings,setSettings]=useState<Settings|null>(null);
  const [settingsLoading,setSettingsLoading]=useState(true);
  const [settingsError,setSettingsError]=useState("");
  const [settingsAttempt,setSettingsAttempt]=useState(0);
  const [form,setForm]=useState({fullName:"",phone:"",email:"",addressLine1:"",addressLine2:"",note:""});
  const [hydrated,setHydrated]=useState(false);
  const [provinceId,setProvinceId]=useState("");
  const [districtId,setDistrictId]=useState("");
  const [wardCode,setWardCode]=useState("");
  const provinces=useAddressList("provinces", Boolean(settings?.cartEnabled));
  const districts=useAddressList(provinceId ? `districts?provinceId=${encodeURIComponent(provinceId)}` : "", Boolean(settings?.cartEnabled));
  const wards=useAddressList(provinceId && districtId ? `wards?provinceId=${encodeURIComponent(provinceId)}&districtId=${encodeURIComponent(districtId)}` : "", Boolean(settings?.cartEnabled));
  const [order,setOrder]=useState<any>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    try{const x=JSON.parse(localStorage.getItem(CART_KEY)||"[]");setItems(Array.isArray(x)?x:[])}catch{}
    setHydrated(true);
  },[]);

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
        if(!controller.signal.aborted)setSettingsError("Chưa kết nối được máy chủ để tải cài đặt giỏ hàng.");
      }finally{
        if(!controller.signal.aborted)setSettingsLoading(false);
      }
    })();
    return ()=>controller.abort();
  },[settingsAttempt]);

  useEffect(()=>{if(!hydrated)return;localStorage.setItem(CART_KEY,JSON.stringify(items));window.dispatchEvent(new Event("the1970-cart-updated"))},[items,hydrated]);

  const subtotal=useMemo(()=>items.reduce((s,x)=>s+Number(x.price||0)*Number(x.qty||0),0),[items]);

  async function checkout(){
    if(busy || !settings?.cartEnabled || !settings.checkoutEnabled || !items.length) return;
    if(!form.fullName.trim() || !form.phone.trim() || !form.addressLine1.trim()) return setError("Vui lòng nhập họ tên, số điện thoại và địa chỉ nhận hàng.");
    const province=provinces.rows.find(x=>x.id===provinceId);
    const district=districts.rows.find(x=>x.id===districtId);
    const ward=wards.rows.find(x=>x.id===wardCode);
    if(!province || !district || !ward) return setError("Vui lòng chọn đủ tỉnh / thành, quận / huyện và phường / xã.");
    try{
      setBusy(true);setError("");
      const r=await fetch(`${commerceBase}/orders`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...form,province:province.name,district:district.name,ward:ward.name,provinceId,districtId,wardCode,market:"VN",items:items.map(x=>({variantId:x.variantId,qty:x.qty}))})
      });
      const j=await r.json().catch(()=>null);if(!r.ok)throw new Error(j?.message||"Không tạo được đơn.");
      setOrder(j);localStorage.removeItem(CART_KEY);window.dispatchEvent(new Event("the1970-cart-updated"));setItems([]);
    }catch(e){setError(e instanceof Error?e.message:"Không tạo được đơn.")}finally{setBusy(false)}
  }

  if(settings && !settings.cartEnabled){
    return <main className="web-cart-shell"><h1>Giỏ hàng đang tắt</h1><Link href="/">Quay lại trang chủ</Link></main>
  }

  if(order){
    return <main className="web-cart-shell">
      <div className="web-order-success">
        <div className="web-cart-kicker">THE 1970</div>
        <h1>Đã tạo đơn {order.orderCode}</h1>
        <p>Tổng thanh toán: <strong>{money(order.finalAmount)}</strong></p>
        <h2>Nhắn tin cho shop</h2>
        <div className="web-message-buttons">
          {order.messengerUrl?<a href={order.messengerUrl} target="_blank" rel="noreferrer">Messenger</a>:null}
          {order.zaloUrl?<a href={order.zaloUrl} target="_blank" rel="noreferrer">Zalo</a>:null}
        </div>
        <p className="web-cart-note">Thiết bị của khách cần đăng nhập Messenger/Zalo để tiếp tục cuộc trò chuyện.</p>
      </div>
    </main>
  }

  return <main className="web-cart-shell">
    <div className="web-cart-head"><div className="web-cart-kicker">THE 1970</div><h1>Giỏ hàng</h1></div>
    <div className="web-cart-grid">
      <section>
        {items.length?items.map((x,i)=><article className="web-cart-item" key={`${x.variantId}-${i}`}>
          <img src={x.image||"/placeholder.svg"} alt={x.name}/>
          <div><Link href={x.slug?`/products/${x.slug}`:"#"}>{x.name}</Link><p>{x.color} / {x.size}</p>
          <div className="web-cart-qty"><button onClick={()=>setItems(v=>v.map((a,j)=>j===i?{...a,qty:Math.max(1,a.qty-1)}:a))}>−</button><span>{x.qty}</span><button onClick={()=>setItems(v=>v.map((a,j)=>j===i?{...a,qty:a.qty+1}:a))}>+</button></div>
          <button className="web-remove" onClick={()=>setItems(v=>v.filter((_,j)=>j!==i))}>Xóa</button></div>
          <strong>{money(x.price*x.qty)}</strong>
        </article>):<p>Chưa có sản phẩm trong giỏ.</p>}
      </section>

      <aside className="web-checkout">
        <h2>Thông tin nhận hàng</h2>
        <div className="web-address-fields">
          <input aria-label="Họ và tên" autoComplete="name" value={form.fullName} onChange={e=>setForm(v=>({...v,fullName:e.target.value}))} placeholder="Họ và tên" disabled={busy}/>
          <input aria-label="Số điện thoại" type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm(v=>({...v,phone:e.target.value}))} placeholder="Số điện thoại" disabled={busy}/>
          <input aria-label="Email" type="email" autoComplete="email" value={form.email} onChange={e=>setForm(v=>({...v,email:e.target.value}))} placeholder="Email (không bắt buộc)" disabled={busy}/>
          <AddressDropdown label="Tỉnh / Thành phố" value={provinceId} data={provinces} disabled={busy} onChange={id=>{setProvinceId(id);setDistrictId("");setWardCode("");setError("");}}/>
          <AddressDropdown label="Quận / Huyện" value={districtId} data={districts} disabled={busy||!provinceId} onChange={id=>{setDistrictId(id);setWardCode("");setError("");}}/>
          <AddressDropdown label="Phường / Xã" value={wardCode} data={wards} disabled={busy||!districtId} onChange={id=>{setWardCode(id);setError("");}}/>
          <input aria-label="Địa chỉ cụ thể" autoComplete="address-line1" value={form.addressLine1} onChange={e=>setForm(v=>({...v,addressLine1:e.target.value}))} placeholder="Số nhà, tên đường, thôn, xóm" disabled={busy}/>
          <input aria-label="Địa chỉ bổ sung" autoComplete="address-line2" value={form.addressLine2} onChange={e=>setForm(v=>({...v,addressLine2:e.target.value}))} placeholder="Địa chỉ bổ sung (nếu có)" disabled={busy}/>
          <textarea aria-label="Ghi chú giao hàng" rows={2} value={form.note} onChange={e=>setForm(v=>({...v,note:e.target.value}))} placeholder="Ghi chú giao hàng" disabled={busy}/>
        </div>
        <div className="web-summary"><span>Tạm tính</span><strong>{money(subtotal)}</strong></div>
        {error?<div className="web-cart-error">{error}</div>:null}
        {settingsLoading?<p className="web-cart-note" role="status">Đang tải cài đặt giỏ hàng…</p>:settingsError?<div className="web-cart-error" role="alert">{settingsError} <button type="button" onClick={()=>setSettingsAttempt(v=>v+1)}>Thử lại</button></div>:settings?.checkoutEnabled?<button className="web-checkout-btn" disabled={busy||!hydrated||!items.length||!provinceId||!districtId||!wardCode} onClick={()=>void checkout()}>{busy?"Đang xử lý...":"Đặt hàng"}</button>:settings?.checkoutEnabled===false?<p className="web-cart-note">Checkout hiện đang tắt trong Cài đặt website.</p>:null}
      </aside>
    </div>
  </main>
}
