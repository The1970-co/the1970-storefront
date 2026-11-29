import {customerCoreFetch,relay} from "@/lib/customer-bff";
export async function GET(){return relay(await customerCoreFetch("/storefront/auth/me"));}
