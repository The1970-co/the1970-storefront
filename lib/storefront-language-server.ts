import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANGUAGE_COOKIE, resolveLanguage } from "./storefront-language";

export const storefrontLanguage = cache(async () => {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const host=requestHeaders.get("host")?.toLowerCase();
  if((host==="the1970.co"||host==="www.the1970.co")&&!requestCookies.get(LANGUAGE_COOKIE)?.value)return "en" as const;
  const country = requestHeaders.get("x-vercel-ip-country") || requestHeaders.get("cf-ipcountry");
  return resolveLanguage(requestCookies.get(LANGUAGE_COOKIE)?.value, country, requestHeaders.get("accept-language"));
});
