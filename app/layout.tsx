import FontLoader from "@/lib/FontLoader";
import type { Metadata } from "next";
import { storefrontLanguage } from "@/lib/storefront-language-server";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getHomepageConfig } from "@/lib/homepage-api";
import { normalizeDetailConfig } from "@/lib/product-detail-presets";
import "./globals.css";
import "./storefront-editorial.css";
import "./site-header.css";

export const metadata: Metadata = {
  title: {
    default: "THE 1970",
    template: "%s | THE 1970",
  },
  description:
    "The 1970 — menswear inspired by vintage American style, refined for everyday wear.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [language,homepage]=await Promise.all([storefrontLanguage(),getHomepageConfig("VN")]);
  const raw=homepage as (typeof homepage & {productDetailConfig?:unknown;publishedConfig?:{productDetailConfig?:unknown}});
  const bottom=normalizeDetailConfig(raw?.productDetailConfig??raw?.publishedConfig?.productDetailConfig).bottom;
  return (
    <html lang={language}>
      <body><FontLoader/>
        <SiteHeader language={language} />
        {children}
        <SiteFooter language={language} publishedBottom={bottom}/>
      </body>
    </html>
  );
}
