import { NextRequest, NextResponse } from 'next/server';
export const dynamic='force-dynamic';
const CORE_API=process.env.CORE_API_URL||process.env.NEXT_PUBLIC_CORE_API_URL||'https://the1970-core-api-production.up.railway.app';
export async function POST(request:NextRequest){
  const origin=request.headers.get('origin');
  if(origin && origin!==request.nextUrl.origin)return NextResponse.json({success:false},{status:403});
  let body:{email?:unknown;language?:unknown;website?:unknown};
  try {
    const text=await request.text();
    if(text.length>2048)return NextResponse.json({success:false},{status:413});
    body=JSON.parse(text);
    if(!body||typeof body.email!=='string')throw new Error('invalid');
  } catch {return NextResponse.json({success:false},{status:400});}
  try {
    const response=await fetch(`${CORE_API.replace(/\/$/,'')}/storefront/newsletter`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:body.email,language:body.language,website:body.website}),cache:'no-store',signal:AbortSignal.timeout(15000)});
    return NextResponse.json({success:response.ok},{status:response.ok?200:response.status,headers:{'Cache-Control':'no-store'}});
  } catch {return NextResponse.json({success:false},{status:502});}
}
