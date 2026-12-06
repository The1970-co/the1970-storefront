"use client";
import { useState, type FormEvent } from "react";

export default function FooterNewsletter({language}:{language:"vi"|"en"}) {
  const t=(vi:string,en:string)=>language==="en"?en:vi;
  const [website,setWebsite]=useState("");
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    setBusy(true);setStatus("");
    try {
      const response=await fetch("/api/storefront/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:email.trim(),language,website})});
      if(!response.ok)throw new Error("subscribe-failed");
      setStatus(t("Đã nhận đăng ký của bạn.","Your subscription has been received."));setEmail("");
    } catch {setStatus(t("Chưa gửi được đăng ký. Vui lòng thử lại.","Unable to subscribe. Please try again."));}
    finally {setBusy(false);}
  }
  return <><h2>{t("Đăng ký nhận email","Sign up for emails")}</h2>
    <form className="pdp-newsletter" onSubmit={submit}>
      <input type="text" name="website" value={website} onChange={e=>setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1}}/>
      <input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder={t("NHẬP ĐỊA CHỈ EMAIL","ENTER EMAIL ADDRESS")} aria-label={t("Địa chỉ email","Email address")} disabled={busy}/>
      <button type="submit" disabled={busy}>{busy?"…":t("ĐĂNG KÝ","SUBMIT")}</button>
    </form>
    <p className="pdp-newsletter-note">{t("Đăng ký để nhận tin tức và ưu đãi từ THE 1970.","Subscribe for news and offers from THE 1970.")}</p>
    <p role="status" aria-live="polite">{status}</p>
  </>;
}
