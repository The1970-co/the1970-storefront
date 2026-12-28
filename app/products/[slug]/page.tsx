import { headers } from "next/headers";
import { marketFromHost } from "@/lib/market";
import { productNameForLanguage } from "@/lib/localized-product-name";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { productPath, siteOrigin, withQuery, validSlug, type QueryParams } from "@/lib/storefront-url";
import { seoProduct, plainText } from "@/lib/storefront-public-seo";
import { storefrontLanguage } from "@/lib/storefront-language-server";
import ProductDetailClient from "@/components/ProductDetailClient";
import { readProductDetailInfo } from "@/lib/size-guide";
import { normalizeDetailConfig, optionsForPreset } from "@/lib/product-detail-presets";

type AnyRecord = Record<string, any>;

function coreBase() {
  return (
    process.env.CORE_API_URL ||
    process.env.NEXT_PUBLIC_CORE_API_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

function num(value: unknown) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
}

function normalizeProduct(raw: AnyRecord,language: "vi"|"en"="vi") {
  const images: Array<{url:string;alt:string}> = Array.isArray(raw?.images)
    ? raw.images
        .map((x: AnyRecord) => ({
          url: String(x?.url || ""),
          alt: String(x?.altVi || x?.altEn || x?.alt || raw?.name || ""),
        }))
        .filter((x: { url: string }) => x.url)
    : [];

  const explicitCover = String(raw?.coverImageUrl || "");
  const apiCover = String(raw?.imageUrl || "");
  const imageUrl = explicitCover || (images.some(image=>image.url===apiCover) ? apiCover : images[0]?.url || apiCover);
  // Preserve all website images and promote the designated cover to the front.
  const cover = images.find((image: {url:string}) => image.url === imageUrl);
  const orderedImages = [...(imageUrl ? [cover || {url:imageUrl,alt:String(raw?.name || "")}] : []), ...images.filter((image: {url:string}) => image.url !== imageUrl)].filter((image,index,all)=>all.findIndex(candidate=>candidate.url===image.url)===index);

  return {
    id: String(raw?.id || ""),
    slug: String(raw?.slug || ""),
    name: productNameForLanguage({...raw,name:String(raw?.name||"")},language),
    titleVi: productNameForLanguage({...raw,name:String(raw?.name||"")},"vi"),
    titleEn: productNameForLanguage({...raw,name:String(raw?.name||"")},"en"),
    shortDescription: String(
      raw?.shortDescription ||
        raw?.shortDescriptionVi ||
        raw?.descriptionShort ||
        "",
    ),
    description: String((language==="en"?raw?.descriptionEn:null)||raw?.description||raw?.descriptionVi||""),
    imageUrl,
    images: orderedImages,
    spin360: raw?.spin360 || null,
    detailInfo: {...readProductDetailInfo(raw?.detailInfo)},
    category: String(raw?.category || ""),
    websiteCategorySlugs: Array.isArray(raw?.websiteCategorySlugs) ? raw.websiteCategorySlugs.map((value: unknown)=>String(value).trim()).filter(Boolean) as string[] : [],
    featured: raw?.featured === true,
    variants: Array.isArray(raw?.variants)
      ? raw.variants.map((v: AnyRecord) => ({
          id: String(v?.id || ""),
          sku: String(v?.sku || ""),
          color: String(v?.color || ""),
          size: String(v?.size || ""),
          price: num(v?.price),
          compareAtPrice: num(v?.compareAtPrice),
          stock: num(v?.stock),
        }))
      : [],
  };
}

async function request(path: string) {
  const url = `${coreBase()}${path}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error(`[storefront] cannot fetch ${url}`, error);
    return null;
  }
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const market = marketFromHost((await headers()).get("host")||"");
  const product = market.code==="INTL"?await request(`/storefront/products/${encodeURIComponent(slug)}?market=INTERNATIONAL`):await seoProduct(slug);
  if (!product || typeof product.slug !== "string") return {robots: {index: false}};
  const title = plainText(product.seoTitleVi || product.name || product.titleVi) || "THE 1970";
  const description = plainText(product.seoDescriptionVi || product.shortDescription || product.description).slice(0, 180);
  const canonical = siteOrigin() + productPath(product.slug);
  const image = String(product.coverImageUrl || product.imageUrl || "");
  const images = /^https?:\/\//i.test(image) ? [image] : undefined;
  return {title, description: description || undefined, alternates: {canonical},
    openGraph: {title, description: description || undefined, url: canonical, images, type: "website"},
    twitter: {card: "summary_large_image", title, description: description || undefined, images}};
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<QueryParams>;
}) {
  const [{slug},query,language] = await Promise.all([params,searchParams,storefrontLanguage()]);
  if (!validSlug(slug)) notFound();

  const market=marketFromHost((await headers()).get("host")||"");
  const marketParam=market.code==="INTL"?"INTERNATIONAL":"VN";
  const [rawProduct, rawProducts, rawHomepage] = await Promise.all([
    request(`/storefront/products/${encodeURIComponent(slug)}?market=${marketParam}`),
    request(`/storefront/products?market=${marketParam}`),
    request(`/storefront/homepage?market=${marketParam}`),
  ]);

  if (!rawProduct || !validSlug(rawProduct.slug)) notFound();
  if (rawProduct.slug !== slug) {
    permanentRedirect(withQuery(productPath(rawProduct.slug), query));
  }

  const publicRows: AnyRecord[] = Array.isArray(rawProducts) ? rawProducts : Array.isArray(rawProducts?.items) ? rawProducts.items : Array.isArray(rawProducts?.data) ? rawProducts.data : [];
  const listRow = publicRows.find(row=>String(row?.slug||"").toLowerCase()===slug.toLowerCase());
  // Older detail endpoints may return only the cover; use the same published product's full gallery when available.
  const validImages = (value: unknown): AnyRecord[] => Array.isArray(value)
    ? value.flatMap(image => typeof image === "string" ? (image.trim() ? [{url:image.trim()}] : []) : image?.url ? [image] : []) : [];
  const detailImages = validImages(rawProduct.images);
  const listImages = validImages(listRow?.images);
  const primary = detailImages.length >= listImages.length ? detailImages : listImages;
  const secondary = primary === detailImages ? listImages : detailImages;
  const combined = [...primary, ...secondary].filter((image,index,array)=>array.findIndex(other=>other.url===image.url)===index);
  const product = normalizeProduct({...rawProduct, images: combined, detailInfo: {...listRow?.detailInfo, ...rawProduct.detailInfo}},language);
  // Both root-slug and nested URLs read the same published CMS settings.
  // Keep each published color on its own real listing URL, with its own gallery and inventory.
  const siblingColors = rawProduct.colorKey && rawProduct.productId ? publicRows.flatMap(row=>{
    if(row.productId!==rawProduct.productId || !row.colorKey || row.slug===rawProduct.slug || !validSlug(row.slug))return [];
    const item=normalizeProduct(row,language);
    const color=item.variants[0]?.color;
    return color?[{slug:item.slug,color,imageUrl:item.imageUrl,available:item.variants.some((v:{stock:number})=>v.stock>0)}]:[];
  }) : [];
  const config = normalizeDetailConfig(rawHomepage?.productDetailConfig ?? rawHomepage?.publishedConfig?.productDetailConfig);
  const detail = Object.prototype.hasOwnProperty.call(config.products, product.slug) ? config.products[product.slug] : {};
  const options = optionsForPreset(config,detail.layout??config.options.layout);

  const allOtherProducts = publicRows.map(row=>normalizeProduct(row,language)).filter(item=>item.slug && item.slug.toLowerCase()!==product.slug.toLowerCase());

  const hasStock = (item: ReturnType<typeof normalizeProduct>) => item.variants.some((v: {stock:number}) => v.stock > 0);
  const categoryMatch = (item: ReturnType<typeof normalizeProduct>) => product.websiteCategorySlugs.length ? item.websiteCategorySlugs.some(slug=>product.websiteCategorySlugs.includes(slug)) : Boolean(product.category && product.category === item.category);
  const score = (item: ReturnType<typeof normalizeProduct>) => (hasStock(item)?8:0)+(categoryMatch(item)?4:0)+(item.featured?1:0);
  const sortedRelated = [...allOtherProducts].sort((a,b)=>score(b)-score(a));
  const relatedBySlug = new Map(sortedRelated.map(item=>[item.slug.toLowerCase(),item]));
  const manualRelated = (detail.relatedSlugs??[]).flatMap(slug=>{
    const item=relatedBySlug.get(slug);
    return item?[item]:[];
  });
  const related = [...manualRelated,...sortedRelated].filter((item,index,all)=>all.findIndex(candidate=>candidate.id===item.id)===index).slice(0,36);
  const mixSlugs = [...new Set((product.detailInfo.styleWithSlugs ?? (detail.mixSlugs || "").split(/[,\n]/)).map(slug=>slug.trim()).filter(Boolean))];
  const publishedBySlug = new Map(allOtherProducts.map(item=>[item.slug.toLowerCase(),item]));
  const mix = (await Promise.all(mixSlugs.slice(0,12).map(async slug=>{
    if (!validSlug(slug) || slug.toLowerCase()===product.slug.toLowerCase()) return null;
    const listed = publishedBySlug.get(slug.toLowerCase());
    if (listed) return listed;
    const row = await request(`/storefront/products/${encodeURIComponent(slug)}?market=${marketParam}`);
    return row && validSlug(row.slug) && row.slug.toLowerCase()!==product.slug.toLowerCase() ? normalizeProduct(row,language) : null;
  }))).filter((item): item is ReturnType<typeof normalizeProduct>=>item!==null).slice(0,9);
  const canonical = siteOrigin() + productPath(product.slug);
  const offers = product.variants.filter((v: {price: number}) => Number.isFinite(v.price) && v.price > 0).map((v: {price:number;stock:number;sku:string}) => ({
    "@type": "Offer", url: canonical, priceCurrency: market.currency, price: v.price,
    availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    ...(v.sku ? {sku: v.sku} : {}),
  }));
  const jsonLd = {"@context":"https://schema.org", "@type":"Product", name:plainText(product.name),
    description:plainText(product.description || product.shortDescription) || undefined,
    image:product.images.map(image => image.url).filter(url => /^https?:\/\//i.test(url)),
    url:canonical, brand:{"@type":"Brand",name:"The 1970"},
    ...(offers.length ? {offers} : {})};
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g, "\\u003c")}} />
    <ProductDetailClient key={product.id} product={product} siblingColors={siblingColors} related={related} options={options} detail={detail} mix={mix} language={language} currency={market.currency} bottom={config.bottom} />
  </>;
}
