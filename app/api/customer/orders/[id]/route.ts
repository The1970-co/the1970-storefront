import {customerCoreFetch,relay} from "@/lib/customer-bff";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){return relay(await customerCoreFetch("/storefront/orders/"+encodeURIComponent((await params).id)));}
