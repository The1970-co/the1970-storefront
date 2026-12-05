import { storefrontLanguage } from "@/lib/storefront-language-server";
import CartClient from "./CartClient";

export default async function CartPage() {
  return <CartClient language={await storefrontLanguage()} />;
}
