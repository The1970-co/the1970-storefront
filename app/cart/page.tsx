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
  codEnabled?:boolean;qrEnabled?:boolean;
};

const CART_KEY="the1970_cart";
const ADDRESS_DRAFT_KEY="the1970_checkout_address_v1";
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
  const [accountName,setAccountName]=useState("");
  const [hydrated,setHydrated]=useState(false);
  const [provinceId,setProvinceId]=useState("");
  const [districtId,setDistrictId]=useState("");
  const [wardCode,setWardCode]=useState("");
  const provinces=useAddressList("provinces", Boolean(settings?.cartEnabled));
  const districts=useAddressList(provinceId ? `districts?provinceId=${encodeURIComponent(provinceId)}` : "", Boolean(settings?.cartEnabled));
  const wards=useAddressList(provinceId && districtId ? `wards?provinceId=${encodeURIComponent(provinceId)}&districtId=${encodeURIComponent(districtId)}` : "", Boolean(settings?.cartEnabled));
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
    if((paymentMethod==="COD"&&!codEnabled)||(paymentMethod==="VIETQR"&&!qrEnabled)) return setError("Chưa có phương thức thanh toán phù hợp.");
    if(!form.fullName.trim() || !form.phone.trim() || !form.addressLine1.trim()) return setError("Vui lòng nhập họ tên, số điện thoại và địa chỉ nhận hàng.");
    const province=provinces.rows.find(x=>x.id===provinceId);
    const district=districts.rows.find(x=>x.id===districtId);
    const ward=wards.rows.find(x=>x.id===wardCode);
    if(!province || !district || !ward) return setError("Vui lòng chọn đủ tỉnh / thành, quận / huyện và phường / xã.");
    try{
      setBusy(true);setError("");
      const r=await fetch(`${commerceBase}/orders`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...form,province:province.name,district:district.name,ward:ward.name,provinceId,districtId,wardCode,market:"VN",paymentMethod,items:items.map(x=>({variantId:x.variantId,qty:x.qty}))})
      });
      const j=await r.json().catch(()=>null);if(!r.ok)throw new Error(j?.message||"Không tạo được đơn.");
      setOrder(j);try{if(j?.paymentMethod==="VIETQR"&&(j.transfer||j.payos))sessionStorage.setItem("the1970_web_qr_receipt",JSON.stringify(j));else sessionStorage.removeItem("the1970_web_qr_receipt");}catch{}localStorage.removeItem(CART_KEY);window.dispatchEvent(new Event("the1970-cart-updated"));setItems([]);
    }catch(e){setError(e instanceof Error?e.message:"Không tạo được đơn.")}finally{setBusy(false)}
  }

  const payosCode=order?.payos?.code;
  const payosToken=order?.payos?.token;
  const payosState=order?.payos?.state;
  useEffect(()=>{
    if(!payosCode||!payosToken||payosState==="PAID")return;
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
      }catch{if(!stopped)setPaymentCheckError("Chưa kiểm tra được giao dịch. Hệ thống sẽ tự thử lại.");}
      if(!stopped)timer=setTimeout(check,5000);
    }
    void check();
    return()=>{stopped=true;controller.abort();if(timer)clearTimeout(timer);};
  },[payosCode,payosToken,payosState,paymentAttempt]);
  useEffect(()=>{if(order?.payos)try{sessionStorage.setItem("the1970_web_qr_receipt",JSON.stringify(order));}catch{}},[order]);
  async function retryPayment(){
    if(paymentRetry||!payosCode||!payosToken)return;
    setPaymentRetry(true);setPaymentCheckError("");
    try{
      const r=await fetch(`${commerceBase}/payos/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:payosCode,token:payosToken,retry:true}),cache:"no-store"});
      const data=await r.json();if(!r.ok||!data?.state)throw new Error("status");
      setOrder((old:any)=>old?.payos?.code===payosCode&&(old.payos.state!=="PAID"||data.state==="PAID"||data.state==="REVIEW")?{...old,transfer:data.transfer||old.transfer,payos:{...old.payos,...data}}:old);
    }catch{setPaymentCheckError("Chưa lấy được mã thanh toán. Không đặt lại đơn; vui lòng thử lại hoặc liên hệ shop.");}
    finally{setPaymentRetry(false);setPaymentAttempt(v=>v+1);}
  }

  if(!order && settings && !settings.cartEnabled){
    return <main className="web-cart-shell"><h1>Giỏ hàng đang tắt</h1><Link href="/">Quay lại trang chủ</Link></main>
  }

  if(order){
    return <main className="web-cart-shell">
      <div className="web-order-success">
        <div className="web-cart-kicker">THE 1970</div>
        <h1>Đã tạo đơn {order.orderCode}</h1>
        <p>Tổng thanh toán: <strong>{money(order.finalAmount)}</strong></p>
        {order.payos ? <section className="web-qr-payment" aria-live="polite">
          {payosState==="PAID"?<><h2 style={{color:"#267343"}}>✓ Thanh toán thành công</h2><p>THE 1970 đã xác nhận nhận đủ {money(order.finalAmount)}. Đơn hàng đang được xử lý.</p></>:payosState==="REVIEW"||payosState==="CLOSED"||payosState==="PARTIAL"?<><h2>{payosState==="PARTIAL"?"Đã nhận một phần thanh toán":payosState==="CLOSED"?"Yêu cầu thanh toán đã đóng hoặc hết hạn":"Cần kiểm tra thanh toán"}</h2><p>Đã ghi nhận qua payOS: {money(Number(order.payos.amountPaid||0))}. Vui lòng liên hệ shop để xác nhận, không chuyển khoản thêm khi chưa được hướng dẫn.</p></>:<>
            <h2>Đang chờ thanh toán</h2>
            {order.transfer?.qrUrl?<><img src={order.transfer.qrUrl} alt="Mã VietQR payOS" width={240} height={240}/><dl><dt>Chủ tài khoản</dt><dd>{order.transfer.accountName}</dd><dt>Số tài khoản</dt><dd>{order.transfer.accountNumber}</dd><dt>Số tiền</dt><dd>{money(order.transfer.amount)}</dd><dt>Nội dung</dt><dd>{order.transfer.transferNote}</dd></dl></>:null}
            {order.payos.checkoutUrl?<a href={order.payos.checkoutUrl}>Mở trang thanh toán payOS</a>:<><p>Chưa lấy được QR. Đơn đã được lưu, không cần đặt lại.</p><button type="button" className="web-checkout-btn" disabled={paymentRetry} onClick={()=>void retryPayment()}>{paymentRetry?"Đang xử lý…":"Thử lấy mã thanh toán"}</button></>}
            <p className="web-cart-note">Website tự kiểm tra giao dịch. Vui lòng giữ trang này sau khi chuyển khoản.</p>
          </>}
          {payosState!=="PAID"&&paymentCheckError?<p className="web-cart-note">{paymentCheckError}</p>:null}
        </section>:order.paymentMethod==="VIETQR" && order.transfer ? <section className="web-qr-payment">
          <h2>Quét mã để chuyển khoản</h2>
          <img src={order.transfer.qrUrl} alt="Mã VietQR chuyển khoản" width={240} height={240} referrerPolicy="no-referrer"/>
          <dl><dt>Ngân hàng</dt><dd>{order.transfer.bankName}</dd><dt>Chủ tài khoản</dt><dd>{order.transfer.accountName}</dd><dt>Số tài khoản</dt><dd>{order.transfer.accountNumber}</dd><dt>Số tiền</dt><dd>{money(order.transfer.amount)}</dd><dt>Nội dung</dt><dd>{order.transfer.transferNote}</dd></dl>
          <p className="web-cart-note">Đơn đang chờ xác nhận thanh toán. Nếu không quét được mã, chuyển khoản theo thông tin trên. Giữ lại mã đơn; shop sẽ xác nhận sau khi nhận đủ tiền.</p>
        </section>:<p>Thanh toán khi nhận hàng (COD).</p>}
        {accountName?<p><Link href="/account/orders">Xem lịch sử đơn hàng</Link></p>:null}
        <h2>Nhắn tin cho shop</h2>
        <div className="web-message-buttons">
          {order.messengerUrl?<a href={order.messengerUrl} target="_blank" rel="noreferrer">Messenger</a>:null}
          {order.zaloUrl?<a href={order.zaloUrl} target="_blank" rel="noreferrer">Zalo</a>:null}
        </div>
        <Link href="/" className="web-checkout-btn" onClick={()=>{try{sessionStorage.removeItem("the1970_web_qr_receipt");}catch{}}}>Tiếp tục mua sắm</Link>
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
        <p className="web-cart-note">{accountName?<>Đặt hàng với tài khoản <strong>{accountName}</strong> · <Link href="/account">Tài khoản</Link></>:<>Đã có tài khoản? <Link href="/account/login?next=cart">Đăng nhập</Link> để lưu đơn vào lịch sử mua hàng.</>}</p>
        <div className="web-address-fields">
          <input aria-label="Họ và tên" autoComplete="name" value={form.fullName} onChange={e=>setForm(v=>({...v,fullName:e.target.value}))} placeholder="Họ và tên" disabled={busy}/>
          <input aria-label="Số điện thoại" type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm(v=>({...v,phone:e.target.value}))} placeholder="Số điện thoại" disabled={busy}/>
          <input aria-label="Email" type="email" autoComplete="email" value={form.email} onChange={e=>setForm(v=>({...v,email:e.target.value}))} placeholder="Email (không bắt buộc)" disabled={busy}/>
          <AddressDropdown label="Tỉnh / Thành phố" value={provinceId} data={provinces} disabled={busy} onChange={id=>{if(id===provinceId)return;setProvinceId(id);setDistrictId("");setWardCode("");setError("");}}/>
          <AddressDropdown label="Quận / Huyện" value={districtId} data={districts} disabled={busy||!provinceId} onChange={id=>{if(id===districtId)return;setDistrictId(id);setWardCode("");setError("");}}/>
          <AddressDropdown label="Phường / Xã" value={wardCode} data={wards} disabled={busy||!districtId} onChange={id=>{setWardCode(id);setError("");}}/>
          <input aria-label="Địa chỉ cụ thể" autoComplete="address-line1" value={form.addressLine1} onChange={e=>setForm(v=>({...v,addressLine1:e.target.value}))} placeholder="Số nhà, tên đường, thôn, xóm" disabled={busy}/>
          <input aria-label="Địa chỉ bổ sung" autoComplete="address-line2" value={form.addressLine2} onChange={e=>setForm(v=>({...v,addressLine2:e.target.value}))} placeholder="Địa chỉ bổ sung (nếu có)" disabled={busy}/>
          <textarea aria-label="Ghi chú giao hàng" rows={2} value={form.note} onChange={e=>setForm(v=>({...v,note:e.target.value}))} placeholder="Ghi chú giao hàng" disabled={busy}/>
        </div>
        {settings?.checkoutEnabled?<fieldset className="web-payment-methods" disabled={busy}>
          <legend>Phương thức thanh toán</legend>
          {codEnabled?<label><input type="radio" name="webPayment" checked={paymentMethod==="COD"} onChange={()=>setPaymentMethod("COD")}/><span><strong>Thanh toán khi nhận hàng (COD)</strong><small>Trả tiền khi nhận sản phẩm.</small></span></label>:null}
          {qrEnabled?<label><input type="radio" name="webPayment" checked={paymentMethod==="VIETQR"} onChange={()=>setPaymentMethod("VIETQR")}/><span><strong>Chuyển khoản ngân hàng (VietQR)</strong><small>Nhận mã QR và thông tin chuyển khoản sau khi đặt hàng.</small></span></label>:null}
          {!codEnabled&&!qrEnabled?<p>Chưa có phương thức thanh toán khả dụng. Vui lòng liên hệ shop.</p>:null}
        </fieldset>:null}
        <div className="web-summary"><span>Tạm tính</span><strong>{money(subtotal)}</strong></div>
        {error?<div className="web-cart-error">{error}</div>:null}
        {settingsLoading?<p className="web-cart-note" role="status">Đang tải cài đặt giỏ hàng…</p>:settingsError?<div className="web-cart-error" role="alert">{settingsError} <button type="button" onClick={()=>setSettingsAttempt(v=>v+1)}>Thử lại</button></div>:settings?.checkoutEnabled?<button className="web-checkout-btn" disabled={busy||!hydrated||!items.length||!provinceId||!districtId||!wardCode||(paymentMethod==="COD"?!codEnabled:!qrEnabled)} onClick={()=>void checkout()}>{busy?"Đang xử lý...":paymentMethod==="VIETQR"?"Đặt hàng & nhận QR":"Đặt hàng"}</button>:settings?.checkoutEnabled===false?<p className="web-cart-note">Checkout hiện đang tắt trong Cài đặt website.</p>:null}
      </aside>
    </div>
  </main>
}
