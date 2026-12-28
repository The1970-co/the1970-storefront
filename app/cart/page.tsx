import { headers } from "next/headers";
import { redirect } from "next/navigation";
import UsCartClient from "./UsCartClient";
import { storefrontLanguage } from "@/lib/storefront-language-server";
import CartClient from "./CartClient";

export default async function CartPage() {
  const host=(await headers()).get("host")?.toLowerCase();
  if(host==="www.the1970.co") redirect("https://the1970.co/cart");
  if(host==="the1970.co") return <UsCartClient/>;
  return <CartClient language={await storefrontLanguage()} />;
}
