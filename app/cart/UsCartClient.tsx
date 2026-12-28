"use client";
import {useEffect,useState} from "react";
import "./cart.css";
type Item={variantId:string;name:string;qty:number;image?:string;imageUrl?:string;color?:string;size?:string};
type Quote={totalCents:number;subtotalCents:number;shippingCents:number;lines:{variantId:string;cents:number}[]};
const cart="the1970_cart",session="the1970_us_checkout_v27";
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const states="AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
async function api(path:string,data:unknown){
  const r=await fetch("/api/storefront/us/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"});
  const j=await r.json();if(!r.ok)throw new Error(j.message||"Checkout unavailable");return j;
}
export default function UsCartClient(){
  const [items,setItems]=useState<Item[]>([]),[quote,setQuote]=useState<Quote|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[paid,setPaid]=useState(""),[resume,setResume]=useState(false),[ready,setReady]=useState(false);
  const [address,setAddress]=useState({fullName:"",email:"",phone:"",addressLine1:"",addressLine2:"",city:"",state:"",postalCode:""});
  const payload=()=>items.map(({variantId,qty})=>({variantId,qty}));
  async function check(){
    const token=sessionStorage.getItem(session);if(!token){setError("Payment session not found. Contact support before paying again.");return;}
    setBusy(true);setError("");
    try{const r=await api("capture",{token});if(["PAID","PACKING","SHIPPED","COMPLETED"].includes(r.status)){setPaid(r.orderId);sessionStorage.removeItem(session);localStorage.removeItem(cart);window.dispatchEvent(new Event("the1970-cart-updated"));setItems([]);setResume(false);history.replaceState(null,"","/cart");}else{setError("Payment has not completed yet. Check again or resume payment.");setResume(true);}}
    catch(e:any){setError(e.message);setResume(true);}finally{setBusy(false);}
  }
  useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem(cart)||"[]"));setResume(!!sessionStorage.getItem(session));if(new URLSearchParams(location.search).get("paypalLive")==="return")void check();}catch{}setReady(true);},[]);
  useEffect(()=>{if(!ready||!items.length)return;let active=true;setQuote(null);api("quote",{items:payload()}).then(j=>{if(active)setQuote(j)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false};},[items,ready]);
  const change=(id:string,qty:number)=>{if(resume)return;const next=items.map(x=>x.variantId===id?{...x,qty}:x).filter(x=>x.qty>0);setItems(next);localStorage.setItem(cart,JSON.stringify(next));window.dispatchEvent(new Event("the1970-cart-updated"));};
  async function start(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");
    try{let token=sessionStorage.getItem(session);if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");sessionStorage.setItem(session,token);}
      setResume(true);const r=await api("start",{token,address,items:payload(),totalCents:quote?.totalCents});if(!/^https:\/\/www\.paypal\.com\//.test(r.approvalUrl))throw Error("Invalid PayPal link");location.assign(r.approvalUrl);
    }catch(e:any){setError(e.message);setBusy(false);}
  }
  async function abandon(){setBusy(true);setError("");try{const token=sessionStorage.getItem(session);if(token)await api("abandon",{token});sessionStorage.removeItem(session);setResume(false);history.replaceState(null,"","/cart");}catch(e:any){setError(e.message)}finally{setBusy(false)}}
  if(paid)return <main className="web-cart-shell"><div className="web-order-success"><h1>Payment confirmed</h1><p>Order US-{paid}</p><a href="/">Continue shopping</a></div></main>;
  return <main className="web-cart-shell"><header className="web-cart-head"><h1>Shopping bag</h1></header><div className="web-cart-grid"><div>{items.map(x=><article className="web-cart-item" key={x.variantId}>{(x.image||x.imageUrl)?<img src={x.image||x.imageUrl} alt=""/>:<span/>}<div><strong>{x.name}</strong><p>{x.color} {x.size}</p><div className="web-cart-qty"><button disabled={resume||busy} onClick={()=>change(x.variantId,x.qty-1)}>−</button><span>{x.qty}</span><button disabled={resume||busy||x.qty>=10} onClick={()=>change(x.variantId,x.qty+1)}>+</button></div></div><strong>{quote?money((quote.lines.find(l=>l.variantId===x.variantId)?.cents||0)*x.qty):"—"}</strong></article>)}{!items.length&&<p>Your bag is empty.</p>}</div>
  <form className="web-checkout" onSubmit={start}><h2>US delivery & payment</h2>{resume?<><p>Resume the same checkout to avoid duplicate payment.</p><button type="button" className="web-checkout-btn" disabled={busy} onClick={check}>Check payment</button><button className="web-checkout-btn" disabled={busy}>Resume PayPal</button><button type="button" className="web-quote-btn" disabled={busy} onClick={abandon}>Cancel unpaid checkout / start again</button></>:<>
  <div className="web-address-fields">{(["fullName","email","phone","addressLine1","addressLine2","city","postalCode"] as const).map((k,i)=><input key={k} required={k!=="addressLine2"} type={k==="email"?"email":k==="phone"?"tel":"text"} placeholder={["Full name","Email","US phone","Street address","Apartment (optional)","City","ZIP code"][i]} value={address[k]} onChange={e=>setAddress({...address,[k]:e.target.value})}/>)}<select required value={address.state} onChange={e=>setAddress({...address,state:e.target.value})}><option value="">State</option>{states.map(s=><option key={s}>{s}</option>)}</select></div>
  <div className="web-summary"><span>Subtotal</span><span>{quote?money(quote.subtotalCents):"—"}</span></div><div className="web-summary"><span>Shipping</span><span>{quote?money(quote.shippingCents):"—"}</span></div><div className="web-summary total"><strong>Total USD</strong><strong>{quote?money(quote.totalCents):"—"}</strong></div>
  <button className="web-checkout-btn" disabled={busy||!quote||!items.length}>{busy?"Connecting…":"Pay with PayPal"}</button><p className="web-cart-note">Payment is processed securely by PayPal. Card payment options depend on eligibility.</p></>}
  {error&&<p className="web-cart-error" role="alert">{error}</p>}</form></div></main>;
}
