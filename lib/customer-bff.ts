import { cookies } from "next/headers";
import { NextResponse } from "next/server";
const ACCESS="the1970_customer_access", REFRESH="the1970_customer_refresh";
export const customerCookieNames={ACCESS,REFRESH};
export const authCookieOptions=(maxAge:number)=>({httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/",maxAge});
export const customerCoreBase=()=> (process.env.CORE_API_URL||process.env.NEXT_PUBLIC_CORE_API_URL||"https://the1970-core-api-production.up.railway.app").replace(/\/$/,"");
export const noStore={"Cache-Control":"no-store, private"};
export function json(data:unknown,status=200){return NextResponse.json(data,{status,headers:noStore});}
export function safeOrigin(req:Request){const origin=req.headers.get("origin");if(!origin)return req.headers.get("sec-fetch-site")!=="cross-site";try{return new URL(origin).host===new URL(req.url).host;}catch{return false;}}
export async function clearCustomerCookies(){const jar=await cookies();jar.delete(ACCESS);jar.delete(REFRESH);}
export async function coreFetch(path:string,init:RequestInit={},token?:string){
  const headers=new Headers(init.headers);headers.set("Accept","application/json");if(init.body)headers.set("Content-Type","application/json");if(token)headers.set("Authorization",`Bearer ${token}`);
  try{return await fetch(customerCoreBase()+path,{...init,headers,cache:"no-store",redirect:"error",signal:init.signal||AbortSignal.timeout(30000)});}catch{return new Response(JSON.stringify({message:"Không kết nối được máy chủ. Vui lòng thử lại."}),{status:502});}
}
export async function customerCoreFetch(path:string,init:RequestInit={}){
  const jar=await cookies();let access=jar.get(ACCESS)?.value;const refresh=jar.get(REFRESH)?.value;
  const renew=async()=>{
    if(!refresh)return null;
    const r=await coreFetch("/storefront/auth/refresh",{method:"POST",body:JSON.stringify({refreshToken:refresh})});
    if(!r.ok){if(r.status===401)await clearCustomerCookies();return r;}
    const data=await r.json().catch(()=>null);if(typeof data?.accessToken!=="string")return new Response(JSON.stringify({message:"Phiên đăng nhập không hợp lệ."}),{status:502});
    access=data.accessToken;jar.set(ACCESS,access!,authCookieOptions(15*60));
    // Compatible with earlier backend rotation; new backend keeps fixed refresh expiry.
    if(typeof data.refreshToken==="string"&&data.refreshToken!==refresh)jar.set(REFRESH,data.refreshToken,authCookieOptions(30*24*60*60));
    return null;
  };
  if(!access){const failure=await renew();if(failure)return failure;}
  if(!access)return new Response(JSON.stringify({message:"Vui lòng đăng nhập."}),{status:401});
  let r=await coreFetch(path,init,access);
  // Only safe reads retry. Never repeat order creation or password changes.
  if(r.status===401 && (!init.method||init.method==="GET") && refresh){const failure=await renew();if(failure)return failure;r=await coreFetch(path,init,access);}
  return r;
}
export async function relay(r:Response){const data=await r.json().catch(()=>({message:"Máy chủ trả dữ liệu không hợp lệ."}));return json(data,r.status);}
export async function authPost(req:Request,path:string,session=false,login=false){
  if(!safeOrigin(req))return json({message:"Yêu cầu không hợp lệ."},403);
  let body:any;try{const raw=await req.text();if(raw.length>16000)return json({message:"Dữ liệu quá lớn."},413);body=JSON.parse(raw||"{}");}catch{return json({message:"Dữ liệu không hợp lệ."},400);}
  const init={method:"POST",body:JSON.stringify(body)};
  const r=session?await customerCoreFetch(path,init):await coreFetch(path,init);
  if(!login||!r.ok)return relay(r);
  const data=await r.json().catch(()=>null);
  if(typeof data?.accessToken!=="string"||typeof data?.refreshToken!=="string")return json({message:"Không nhận được phiên đăng nhập."},502);
  const jar=await cookies();jar.set(ACCESS,data.accessToken,authCookieOptions(15*60));jar.set(REFRESH,data.refreshToken,authCookieOptions(30*24*60*60));return json({user:data.user});
}
