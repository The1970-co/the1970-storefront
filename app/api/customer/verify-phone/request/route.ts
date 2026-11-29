import {authPost} from "@/lib/customer-bff";
export async function POST(req:Request){return authPost(req,"/storefront/auth/verify-phone/request",true,false);}
