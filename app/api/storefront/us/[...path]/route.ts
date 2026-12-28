import { NextRequest, NextResponse } from "next/server";
export const dynamic="force-dynamic";
const fail=(message:string,status:number)=>NextResponse.json({message},{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
  const path=(await params).path.join("/");
  if(!["quote","start","capture","abandon"].includes(path))return fail("Not found",404);
  if(req.nextUrl.origin!=="https://the1970.co"||req.headers.get("origin")!=="https://the1970.co")return fail("Invalid origin",403);
  const key=process.env.PAYPAL_LIVE_STOREFRONT_SECRET;
  const core=process.env.CORE_API_URL||process.env.NEXT_PUBLIC_CORE_API_URL;
  if(!key||key.length<32||!core||!core.startsWith("https://"))return fail("US checkout not configured",503);
  const raw=await req.text();if(raw.length>32768)return fail("Request too large",413);
  try{
    const data=JSON.parse(raw);if(!data||typeof data!=="object"||Array.isArray(data))return fail("Invalid request",400);
    const r=await fetch(core.replace(/\/$/,"")+"/us/checkout/"+path,{method:"POST",headers:{"Content-Type":"application/json","x-us-storefront-secret":key},body:raw,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(55000)});
    const out=await r.json();
    return NextResponse.json(r.status>=500?{message:"Checkout not confirmed. Retry the same payment."}:out,{status:r.status,headers:{"Cache-Control":"no-store"}});
  }catch{return fail("Checkout not confirmed. Retry the same payment.",502);}
}
