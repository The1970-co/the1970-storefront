import {authPost,clearCustomerCookies} from "@/lib/customer-bff";
export async function POST(req:Request){const r=await authPost(req,"/storefront/auth/change-password",true);if(r.ok)await clearCustomerCookies();return r;}
