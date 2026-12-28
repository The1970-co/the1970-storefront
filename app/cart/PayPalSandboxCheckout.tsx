"use client";
import {useEffect,useRef,useState} from "react";

const STORAGE="the1970_paypal_sandbox_intent";
type Item={variantId:string;qty:number};
type Session={requestToken:string;cart:string;subtotal:number};
export function paypalSandboxEnabled() {
  return process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_ENABLED==="true" &&
    typeof window!=="undefined" &&
    window.location.origin===process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_STOREFRONT_URL;
}
export function paypalSandboxReturn() {
  return paypalSandboxEnabled() && new URLSearchParams(window.location.search).has("paypalSandbox");
}
function read():Session|null {
  try { const x=JSON.parse(sessionStorage.getItem(STORAGE)||"null");return x&&/^[a-f0-9]{64}$/.test(x.requestToken)&&typeof x.cart==="string"&&typeof x.subtotal==="number"?x:null; } catch {return null;}
}
async function api(path:string,body:unknown) {
  const r=await fetch("/api/storefront/commerce/paypal-sandbox/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(55000)});
  if(!r.ok)throw new Error("test request failed");
  return r.json();
}
export default function PayPalSandboxCheckout({items,english}:{items:Item[];english:boolean}) {
  const t=(vi:string,en:string)=>english?en:vi;
  const [enabled,setEnabled]=useState(false),[session,setSession]=useState<Session|null>(null);
  const [key,setKey]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
  const [done,setDone]=useState(false);
  const lock=useRef(false);
  const subtotal=items.length<=100&&items.every(x=>Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=99)&&new Set(items.map(x=>x.variantId)).size===items.length?items.reduce((sum,x)=>sum+x.qty,0):0;
  const cart=JSON.stringify([...items].sort((a,b)=>a.variantId.localeCompare(b.variantId)));
  useEffect(()=>{
    if(!paypalSandboxEnabled())return;
    setEnabled(true);setSession(read());
    const url=new URL(window.location.href), result=url.searchParams.get("paypalSandbox");
    if(result){
      setStatus(result==="cancel"?t("Đã hủy ở PayPal. Có thể mở lại phiên test.","Cancelled at PayPal. You can resume the test."):t("Đã quay lại từ PayPal. Bấm kiểm tra để xác minh giao dịch test.","Returned from PayPal. Verify the test payment."));
      for(const p of ["paypalSandbox","token","PayerID"])url.searchParams.delete(p);
      window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
    }
  },[english]);
  async function start() {
    if(lock.current||!subtotal||!key||done)return;
    lock.current=true;setBusy(true);setStatus("");
    try {
      const existing=read();
      if(existing&&(existing.cart!==cart||existing.subtotal!==subtotal)) {setStatus(t("Giỏ đã thay đổi. Kiểm tra hoặc kết thúc phiên test cũ trước.","Cart changed. Verify or finish the old test first."));return;}
      const next=existing||{requestToken:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join(""),cart,subtotal};
      sessionStorage.setItem(STORAGE,JSON.stringify(next));setSession(next);
      const data=await api("start",{requestToken:next.requestToken,testKey:key,items:JSON.parse(cart),expectedSubtotal:subtotal});
      setKey("");
      if(data.status==="COMPLETED"){setDone(true);setStatus(t("Đã ghi nhận phiên test. Không có đơn thật.","Test recorded. No real order."));return;}
      const url=new URL(data.approvalUrl);
      if(url.origin!=="https://www.sandbox.paypal.com"||url.pathname!=="/checkoutnow"||url.username||url.password)throw new Error("unsafe URL");
      window.location.assign(url.href);
    }catch{setStatus(t("Chưa mở được PayPal Sandbox. Nhập lại mã test và thử lại cùng phiên.","Could not open PayPal Sandbox. Re-enter the test key and retry this session."));}
    finally{lock.current=false;setBusy(false);}
  }
  async function verify(){
    if(lock.current||!session)return;
    lock.current=true;setBusy(true);setStatus("");
    try{
      const result=await api("capture",{requestToken:session.requestToken});
      if(result.status==="COMPLETED"){setDone(true);setStatus(t("PayPal đã xác minh thanh toán test. Không tạo đơn thật, không trừ tồn và không ghi doanh thu.","PayPal verified the test payment. No real order, stock change or revenue."));}
      else setStatus(t("PayPal chưa xác nhận thanh toán. Mở lại phiên test hoặc kiểm tra lại.","PayPal has not confirmed payment. Resume the test or check again."));
    }catch{setStatus(t("Chưa xác minh được. Thử kiểm tra lại cùng phiên.","Verification unavailable. Check the same session again."));}
    finally{lock.current=false;setBusy(false);}
  }
  if(!enabled)return null;
  return <section className="web-payment-methods" aria-label="PayPal Sandbox" style={{marginTop:16,padding:12,border:"1px dashed #8b7354",display:"grid",gap:10}}>
    <strong>PayPal · SANDBOX</strong>
    <small>{t("Giá thử tự động 1 USD/sản phẩm. Không thu tiền thật, không phí vận chuyển.","Automatic test price: USD 1 per item. No real charge or shipping fee.")}</small>
    <div className="web-summary"><span>{t("Tổng tiền test","Test total")}</span><strong>${subtotal.toFixed(2)} USD</strong></div>
    {!done&&<><input type="password" autoComplete="off" maxLength={256} value={key} onChange={e=>setKey(e.target.value)} placeholder={t("Mã truy cập test","Test access key")} aria-label={t("Mã truy cập test","Test access key")} disabled={busy}/>
    <button type="button" className="web-checkout-btn" disabled={busy||!subtotal||!key} onClick={()=>void start()}>{busy?t("Đang xử lý…","Processing…"):t("Mở PayPal Sandbox","Open PayPal Sandbox")}</button>
    {session&&<button type="button" disabled={busy} onClick={()=>void verify()}>{t("Kiểm tra / hoàn tất thanh toán test","Verify / complete test payment")}</button>}</>}
    {status&&<p role="status">{status}</p>}
    {session&&<button type="button" disabled={busy} onClick={()=>{if(!done&&!window.confirm(t("Bỏ phiên test trên trình duyệt? Giao dịch đã thực hiện trên Sandbox vẫn còn.","Discard local test session? Existing Sandbox transactions remain.")))return;sessionStorage.removeItem(STORAGE);setSession(null);setDone(false);setStatus("");}}>{t("Kết thúc phiên test","End test session")}</button>}
  </section>;
}
