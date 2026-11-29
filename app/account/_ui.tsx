"use client";
import Link from "next/link";
import {useEffect,useState,type ReactNode} from "react";
export type User={id:string;fullName:string;phone:string;email?:string|null;phoneVerified?:boolean};
export const money=(v:unknown,currency="VND")=>new Intl.NumberFormat("vi-VN",{style:"currency",currency:currency==="USD"?"USD":"VND"}).format(Number(v||0));
export const orderStatus:Record<string,string>={NEW:"Đã đặt hàng",APPROVED:"Đã xác nhận",PACKING:"Đang chuẩn bị",SHIPPED:"Đang vận chuyển",COMPLETED:"Hoàn thành",CANCELLED:"Đã hủy"};
export const paymentStatus:Record<string,string>={UNPAID:"Chưa thanh toán",PARTIAL:"Thanh toán một phần",PAID:"Đã thanh toán",PENDING_COD:"Chờ thu hộ COD",REFUNDED:"Đã hoàn tiền",FAILED:"Thanh toán thất bại"};
export function msg(data:any,fallback:string){return Array.isArray(data?.message)?data.message.join(" · "):typeof data?.message==="string"?data.message:fallback;}
export async function api(path:string,body?:unknown){const r=await fetch("/api/customer/"+path,{cache:"no-store",...(body!==undefined?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});const data=await r.json().catch(()=>null);return {r,data};}
export function useUser(){const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");useEffect(()=>{let active=true;api("me").then(({r,data})=>{if(!active)return;if(r.ok&&data?.id)setUser(data);else if(r.status!==401)setError(msg(data,"Không tải được tài khoản."));}).catch(()=>{if(active)setError("Không kết nối được máy chủ.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);return {user,setUser,loading,error};}
export function Shell({title,children,narrow=false}:{title:string;children:ReactNode;narrow?:boolean}){return <main className={`ca-wrap${narrow?" ca-narrow":""}`}><p className="ca-kicker">THE 1970 / TÀI KHOẢN</p><h1>{title}</h1>{children}</main>}
export function Nav(){return <nav className="ca-tabs"><Link href="/account">Tổng quan</Link><Link href="/account/orders">Đơn hàng</Link><Link href="/account/change-password">Đổi mật khẩu</Link></nav>}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="ca-field">{label}{children}</label>}
export function ErrorText({error}:{error:string}){return error?<p className="ca-error" role="alert">{error}</p>:null;}
export function LoginPrompt(){return <p>Vui lòng <Link href="/account/login">đăng nhập</Link> để tiếp tục.</p>}
export function nextPath(){return typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("next")==="cart"?"/cart":"/account";}
