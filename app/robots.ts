import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/storefront-url";
export default function robots(): MetadataRoute.Robots {
  return {rules:{userAgent:"*",allow:"/",disallow:["/api/","/account/","/cart","/checkout"]},sitemap:siteOrigin()+"/sitemap.xml"};
}
