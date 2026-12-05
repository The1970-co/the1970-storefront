"use client";

import Link from "next/link";
import ProductSpin360, {hasSpin360, type Spin360} from "@/components/ProductSpin360";
// Load the full PDP stylesheet wherever this component is mounted.
import "../app/products/[slug]/product-detail.css";
import "./product-detail-refined.css";
import "./product-detail-rl.css";
import RLGallery from "./RLGallery";
import {sizeValue,displayMeasurement,detailCopyStyle,detailLines,detailSectionTitle,type DetailLanguage,DETAIL_FONTS,introductionFromLegacy,type ProductDetailInfo} from "@/lib/size-guide";
import { useEffect, useMemo, useState, useRef, type CSSProperties } from "react";
import { DEFAULT_DETAIL_OPTIONS, normalizeDetailConfig, parseMeasurements, type ProductDetailOptions, type ProductDetailContent } from "@/lib/product-detail-presets";

type Variant = {
  id: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  compareAtPrice: number;
  stock: number;
};

type Product = {
  id: string;
  slug: string;
  name: string;
  titleVi?: string;
  titleEn?: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  images: Array<{ url: string; alt: string }>;
  category: string;
  featured?: boolean;
  variants: Variant[];
  spin360?: Spin360 | null;
  detailInfo?: ProductDetailInfo;
};

type CartItem = {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  titleVi?: string;
  titleEn?: string;
  color: string;
  size: string;
  price: number;
  image: string;
  qty: number;
};

const CART_KEY = "the1970_cart";

function money(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

function colorHex(name: string) {
  const key = name.toLowerCase();

  if (key.includes("black") || key.includes("đen")) return "#202020";
  if (key.includes("navy") || key.includes("xanh than")) return "#27313d";
  if (key.includes("blue") || key.includes("xanh")) return "#5f7180";
  if (key.includes("olive") || key.includes("rêu")) return "#6d7157";
  if (key.includes("sage")) return "#8a8d79";
  if (key.includes("tobacco") || key.includes("nâu")) return "#8b5d3b";
  if (key.includes("cognac")) return "#9b5d32";
  if (key.includes("sand") || key.includes("be")) return "#b9a98d";
  if (key.includes("grey") || key.includes("gray") || key.includes("xám")) return "#7b7b76";
  if (key.includes("white") || key.includes("trắng")) return "#eeeeea";
  if (key.includes("burgundy") || key.includes("wine") || key.includes("đỏ")) return "#714245";

  return "#8d887d";
}

function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function stripHtml(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export default function ProductDetailClient({
  product,
  related = [],
  options: publishedOptions = DEFAULT_DETAIL_OPTIONS,
  detail = {},
  mix = [],
  language = "vi",
}: {
  product: Product;
  related?: Product[];
  options?: ProductDetailOptions;
  detail?: ProductDetailContent;
  mix?: Product[];
  language?: DetailLanguage;
}) {
  const t=(vi:string,en:string)=>language==="en"?en:vi;
  const colors = useMemo(
    () => unique(product.variants.map((v) => v.color)),
    [product.variants],
  );

  const firstAvailableColor =
    colors.find((color) =>
      product.variants.some((v) => v.color === color && v.stock > 0),
    ) ||
    colors[0] ||
    "";

  const [selectedColor, setSelectedColor] = useState(firstAvailableColor);
  const [selectedSize, setSelectedSize] = useState("");
  const [qty, setQty] = useState(1);
  const [drawer, setDrawer] = useState<"size" | "material" | "specifications" | "shipping" | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [message, setMessage] = useState("");
  const [previewOptions,setPreviewOptions]=useState<ProductDetailOptions|null>(null);
  useEffect(()=>{
    if(window.parent===window || !new URLSearchParams(window.location.search).has("pdpPreview"))return;
    const allowed=new Set(["https://operations.the1970.co"]);
    if(["localhost","127.0.0.1"].includes(window.location.hostname)){
      allowed.add("http://localhost:3000");
      allowed.add("http://127.0.0.1:3000");
    }
    function receive(event: MessageEvent){
      if(event.source!==window.parent || !allowed.has(event.origin) || event.data?.type!=="THE1970_PDP_PREVIEW")return;
      setPreviewOptions(normalizeDetailConfig({options:event.data.options}).options);
    }
    window.addEventListener("message",receive);
    for(const origin of allowed)window.parent.postMessage({type:"THE1970_PDP_READY"},origin);
    return ()=>window.removeEventListener("message",receive);
  },[]);
  const options=previewOptions ?? publishedOptions;
  const rl = options.layout === "RL";
  const revive = options.layout === "REVIVE";
  const editorial = options.layout === "ZARA";
  const swipe = options.mobileGallery === "SWIPE" || (options.mobileGallery !== "LEGACY" && (rl||revive||options.layout==="COMPACT"));
  const fullBleed = options.mobileFullBleed ?? rl;
  const sticky = options.mobileStickyCart ?? rl;
  const buyRef = useRef<HTMLDivElement>(null);
  const [stickyVisible,setStickyVisible] = useState(false);
  const [recent,setRecent] = useState<Array<{slug:string;name:string;imageUrl:string;price:number}>>([]);
  useEffect(()=>{
    const node=buyRef.current;
    if(!sticky||!node||typeof IntersectionObserver==="undefined")return;
    const observer=new IntersectionObserver(([entry])=>setStickyVisible(!entry.isIntersecting && entry.boundingClientRect.bottom<=0));
    observer.observe(node);return()=>observer.disconnect();
  },[sticky]);
  useEffect(()=>{
    if(!(options.recentEnabled??rl))return;
    try {const raw=JSON.parse(localStorage.getItem("the1970_recent_products")||"[]");
      const prior=Array.isArray(raw)?raw.filter(x=>x&&typeof x.slug==="string"&&typeof x.name==="string"&&typeof x.imageUrl==="string"&&typeof x.price==="number"&&x.slug!==product.slug).slice(0,8):[];
      setRecent(prior);
      const prices=product.variants.map(v=>v.price).filter(p=>p>0);
      localStorage.setItem("the1970_recent_products",JSON.stringify([{slug:product.slug,name:product.name,imageUrl:product.imageUrl,price:prices.length?Math.min(...prices):0},...prior].slice(0,8)));
    }catch{}
  },[product,options.recentEnabled,rl]);
  const images = product.images?.length ? product.images : product.imageUrl ? [{url:product.imageUrl,alt:product.name}] : [];
  const layoutStyle = {
    "--pdp-width": `${Math.round(options.maxWidth*(options.layout==="COMPACT"?Math.min(options.compactWidth??100,80):options.compactWidth??100)/100)}px`, "--pdp-hero": `${options.heroWidth}%`, "--pdp-gap": `${options.gap}px`,
    "--pdp-cols": options.imageColumns, "--pdp-ratio": options.imageRatio === "SQUARE" ? "1 / 1" : options.imageRatio === "PORTRAIT" ? "4 / 5" : "auto",
    "--pdp-title": `${options.titleSize}px`, "--pdp-font": options.informationFont ? DETAIL_FONTS[options.informationFont] : options.font === "SERIF" ? "Georgia, serif" : "Arial, Helvetica, sans-serif",
    "--pdp-related-cols": Math.min(4,options.relatedColumns), "--pdp-related-tablet": Math.min(4,options.relatedColumns), "--pdp-mobile-cols": Math.min(2,options.imageColumns),
  } as CSSProperties;

  const colorVariants = useMemo(() => {
    return selectedColor
      ? product.variants.filter((v) => v.color === selectedColor)
      : product.variants;
  }, [product.variants, selectedColor]);

  const sizes = useMemo(
    () => unique(colorVariants.map((v) => v.size)),
    [colorVariants],
  );

  const selectedVariant =
    colorVariants.find((v) => v.size === selectedSize) || null;

  const productHasStock = product.variants.some((v) => v.stock > 0);

  const prices = product.variants
    .filter((v) => v.price > 0)
    .map((v) => v.price);

  const displayPrice =
    selectedVariant?.price ||
    (prices.length ? Math.min(...prices) : 0);

  const comparePrice =
    selectedVariant?.compareAtPrice ||
    Math.max(
      0,
      ...product.variants.map((v) => v.compareAtPrice || 0),
    );

  const currentImage =
    product.imageUrl || images[0]?.url || "";

  const materialText = product.detailInfo?.material ?? detail.material ?? "";
  const specificationsText = product.detailInfo?.specifications?.trim() || "";
  const shippingText = product.detailInfo?.shipping?.trim() || t("Vui lòng liên hệ The 1970 để được tư vấn về giao hàng và chính sách đổi trả hiện hành.","Please contact The 1970 for shipping and return information.");
  const introText = product.detailInfo?.introduction ?? introductionFromLegacy(product.description,product.shortDescription);
  const copyStyles = options.sectionStyles;
  const showMix = rl && mix.length > 0;

  useEffect(() => {
    if (!drawer && !cartOpen) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawer(null);
        setCartOpen(false);
      }
    };

    document.addEventListener("keydown", key);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
    };
  }, [drawer, cartOpen]);

  function isSizeAvailable(size: string) {
    return colorVariants.some((v) => v.size === size && v.stock > 0);
  }

  function chooseColor(color: string) {
    setSelectedColor(color);
    setSelectedSize("");
    setMessage("");
  }

  function stickyAdd() {
    if(!selectedVariant || selectedVariant.stock<=0){setMessage(t("Chọn size còn hàng trước khi thêm vào giỏ.","Choose an available size before adding to your bag."));document.querySelector(".ts-pdp-size-section")?.scrollIntoView({behavior:"smooth",block:"center"});return;}
    addToCart();
  }
  function addToCart() {
    if(previewOptions)return;
    if (!productHasStock) {
      setMessage(t("Sản phẩm hiện đã hết hàng.","This product is out of stock."));
      return;
    }

    if (!selectedVariant || selectedVariant.stock <= 0) {
      setMessage(t("Chọn size còn hàng trước khi thêm vào giỏ.","Choose an available size before adding to your bag."));
      return;
    }

    const next = readCart();
    const found = next.findIndex(
      (item) => item.variantId === selectedVariant.id,
    );

    if (found >= 0) {
      next[found] = {
        ...next[found],
        qty: next[found].qty + qty,
      };
    } else {
      next.push({
        productId: product.id,
        variantId: selectedVariant.id,
        slug: product.slug,
        name: product.name,
        titleVi: product.titleVi,
        titleEn: product.titleEn,
        color: selectedVariant.color,
        size: selectedVariant.size,
        price: selectedVariant.price,
        image: currentImage,
        qty,
      });
    }

    localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("the1970-cart-updated"));
    setCart(next);
    setMessage("");
    setCartOpen(true);
  }

  function removeCartItem(index: number) {
    const next = [...cart];
    next.splice(index, 1);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("the1970-cart-updated"));
    setCart(next);
  }

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );

  return (
    <>
      <main className={`ts-pdp ${editorial ? "pdp-editorial" : "pdp-classic"}${previewOptions?" pdp-preview":""}${rl?" pdp-rl":revive?" pdp-revive":options.layout==="COMPACT"?" pdp-compact":""}${images.length>0&&(rl||revive||swipe)?" pdp-has-rl-gallery":""}${swipe&&images.length>0?" pdp-swipe":""}${fullBleed?" pdp-mobile-bleed":""}${(options.relatedSwipe??rl)?" pdp-related-swipe":""}${sticky&&stickyVisible&&!drawer&&!cartOpen?" pdp-sticky-active":""}${options.imageRatio === "NATURAL" ? " pdp-original-ratio" : ""}`} style={layoutStyle}>
        <div className="ts-pdp-shell">
          {(rl||revive||swipe)&&images.length>0?<RLGallery language={language} images={images} name={product.name} desktop={rl||revive} thumbnails={revive} mobile={swipe} counter={options.galleryCounter??(rl||revive)} zoom={options.galleryZoom??(rl||revive)} ratio={options.imageRatio} spin={product.spin360}/>:null}
          <section className={`ts-pdp-gallery pdp-legacy-gallery${images.length <= 1 ? " pdp-single-image" : ""}`} aria-label={t("Ảnh sản phẩm","Product images")}>
            {(editorial ? images.slice(0,1) : images).map((image,index)=>(
              <figure className={`ts-pdp-image ts-pdp-image-${(index % 4)+1}${options.imageRatio === "NATURAL" ? " pdp-hero-natural" : ""}`} key={`${image.url}-${index}`}>
                <DetailImage image={image} name={product.name} index={index} priority={index===0} hero={editorial}/>
                {index===0 ? <div className="pdp-spin360-overlay"><ProductSpin360 spin={product.spin360} name={product.name}/></div> : null}
              </figure>
            ))}
            {!images.length?<div className="ts-pdp-image-empty">{t("Chưa có ảnh website","No product photos yet")} <ProductSpin360 spin={product.spin360} name={product.name}/></div>:null}
          </section>

          <aside className="ts-pdp-info">
            <div className="ts-pdp-sticky">
              <nav className="ts-pdp-breadcrumb" aria-label="Breadcrumb">
                <Link href="/">{t("Trang chủ","Home")}</Link>
                <span>/</span>
                <Link href="/collections/all">
                  {product.category || t("Sản phẩm","Products")}
                </Link>
              </nav>

              <div className="ts-pdp-title-row">
                <div>
                  <h1>{product.name}</h1>
                  {selectedColor ? (
                    <div className="ts-pdp-subtitle">{selectedColor}</div>
                  ) : null}
                </div>

                <div className="ts-pdp-price-wrap">
                  <strong>
                    {displayPrice > 0 ? money(displayPrice) : t("Liên hệ","Contact us")}
                  </strong>
                  {comparePrice > displayPrice && displayPrice > 0 ? (
                    <del>{money(comparePrice)}</del>
                  ) : null}
                </div>
              </div>

              {hasSpin360(product.spin360) ? (
                <div style={{ margin: "0 0 18px", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <ProductSpin360 spin={product.spin360} name={product.name} label={t("Xem sản phẩm 360°","View product in 360°")} />
                </div>
              ) : null}

              {colors.length ? (
                <section className="ts-pdp-option">
                  <div className="ts-pdp-option-head">
                    <span>
                      Màu: <strong>{selectedColor}</strong>
                    </span>
                  </div>

                  <div className="ts-pdp-colors">
                    {colors.map((color) => {
                      const available = product.variants.some(
                        (v) => v.color === color && v.stock > 0,
                      );

                      return (
                        <button
                          key={color}
                          type="button"
                          aria-label={color}
                          title={`${color}${available ? "" : t(" — Hết hàng"," — Out of stock")}`}
                          className={`ts-pdp-color ${
                            selectedColor === color ? "is-active" : ""
                          } ${!available ? "is-disabled" : ""}`}
                          onClick={() => chooseColor(color)}
                        >
                          <span style={{ background: colorHex(color) }} />
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {sizes.length ? (
                <section className="ts-pdp-option ts-pdp-size-section">
                  <div className="ts-pdp-option-head">
                    <span>
                      Size
                      {selectedSize ? (
                        <>
                          : <strong>{selectedSize}</strong>
                        </>
                      ) : null}
                    </span>

                    <button
                      type="button"
                      className="ts-pdp-guide-link"
                      onClick={() => setDrawer("size")}
                    >
                      {t("Hướng dẫn chọn size","Size guide")}
                    </button>
                  </div>

                  <div className="ts-pdp-sizes">
                    {sizes.map((size) => {
                      const available = isSizeAvailable(size);

                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!available}
                          className={
                            selectedSize === size ? "is-active" : ""
                          }
                          onClick={() => {
                            setSelectedSize(size);
                            setMessage("");
                          }}
                        >
                          <span>{size}</span>
                          {!available ? <i /> : null}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {message ? (
                <div className="ts-pdp-message">{message}</div>
              ) : null}

              <div ref={buyRef} className="ts-pdp-buy-row">
                <div className="ts-pdp-qty">
                  <button
                    type="button"
                    aria-label={t("Giảm số lượng","Decrease quantity")}
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    aria-label={t("Tăng số lượng","Increase quantity")}
                    onClick={() => setQty((value) => value + 1)}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="ts-pdp-add"
                  disabled={!productHasStock}
                  onClick={addToCart}
                >
                  {productHasStock ? t("THÊM VÀO GIỎ","ADD TO BAG") : t("HẾT HÀNG","OUT OF STOCK")}
                </button>
              </div>

              <div className="ts-pdp-benefits">
                <div>
                  <span>✓</span>
                  <p>{t("Hỗ trợ đổi size theo chính sách The 1970","Size exchanges under The 1970 policy")}</p>
                </div>
                <div>
                  <span>✓</span>
                  <p>{t("Giao hàng toàn quốc","Nationwide delivery in Vietnam")}</p>
                </div>
                <div>
                  <span>✓</span>
                  <p>{t("Tư vấn size trước khi đặt hàng","Sizing advice before ordering")}</p>
                </div>
              </div>

              <div className="pdp-inline-details">
                {introText ? <section className="pdp-copy-section" style={detailCopyStyle(copyStyles?.introduction) as CSSProperties}>
                  {product.detailInfo?.showIntroductionTitle && <h3 lang={language}>{detailSectionTitle(product.detailInfo,"introduction",language)}</h3>}
                  <p className="pdp-product-intro">{introText}</p>
                </section> : null}
                {materialText ? (
                  <section className="pdp-copy-section" style={detailCopyStyle(copyStyles?.material) as CSSProperties}>
                    <h3 lang={language}>{detailSectionTitle(product.detailInfo,"material",language)}</h3>
                    <ul className="pdp-material-list pdp-material-dot">
                      {detailLines(materialText).map((line,index)=><li key={index}>{line}</li>)}
                    </ul>
                  </section>
                ) : null}
                {specificationsText && <section className="pdp-copy-section" style={detailCopyStyle(copyStyles?.specifications) as CSSProperties}>
                  <h3 lang={language}>{detailSectionTitle(product.detailInfo,"specifications",language)}</h3>
                  <ProductDetailNotes text={specificationsText}/>
                </section>}
                <details className="pdp-shipping-inline" style={detailCopyStyle(copyStyles?.shipping) as CSSProperties}>
                  <summary lang={language}>{detailSectionTitle(product.detailInfo,"shipping",language)}</summary>
                  <div className="pdp-shipping-content">
                    <p>{shippingText}</p>
                  </div>
                </details>
              </div>


            </div>
            {showMix && <StyleWith key={product.id} products={mix} language={language}/>}
          </aside>
        </div>

        {editorial && images.length>1 ? <section className={`pdp-editorial-images ${options.imageRatio==="NATURAL"?"pdp-natural":""}`} aria-label={t("Ảnh chi tiết sản phẩm","Product detail images")}>{images.slice(1).map((image,index)=><figure key={`${image.url}-${index}`}><DetailImage image={image} name={product.name} index={index+1}/></figure>)}</section>:null}

        {(options.productVideoEnabled??rl)&&detail.videoUrl&&/^https:\/\//i.test(detail.videoUrl)?<section className="pdp-rl-extra"><h2>{t("Khám phá sản phẩm","Explore the product")}</h2><video src={detail.videoUrl} controls playsInline preload="metadata" /></section>:null}
        {options.relatedEnabled && related.length ? (
          <section className="ts-pdp-related">
            <div className="ts-pdp-related-head">
              <h2>{t("Có thể bạn quan tâm","You may also like")}</h2>
              <Link href="/collections/all">{t("Xem tất cả","View all")}</Link>
            </div>

            <div className="ts-pdp-related-grid">
              {related.slice(0,4).map((item) => {
                const relatedPrices = item.variants
                  .filter((v) => v.price > 0)
                  .map((v) => v.price);
                const price = relatedPrices.length
                  ? Math.min(...relatedPrices)
                  : 0;
                const available = item.variants.some((v) => v.stock > 0);

                return (
                  <article className="ts-pdp-related-card spin360-related-card" key={item.id}>
                    <Link href={`/products/${item.slug}`}>
                    <div className="ts-pdp-related-image">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={optimizedImage(item.imageUrl,480)} srcSet={imageSrcSet(item.imageUrl,[240,480,640])} sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 20vw" loading="lazy" decoding="async" alt={item.name} />
                      ) : null}
                      {!available ? (
                        <span className="ts-pdp-related-badge">
                          {t("Hết hàng","Out of stock")}
                        </span>
                      ) : null}
                    </div>

                    <div className="ts-pdp-related-info">
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.variants.find((v) => v.color)?.color || item.category}</p>
                      </div>
                      <strong>{price ? money(price) : t("Liên hệ","Contact us")}</strong>
                    </div>
                    </Link>
                    <div className="spin360-related-trigger"><ProductSpin360 spin={item.spin360} name={item.name} compact/></div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
        {(options.recentEnabled??rl)&&recent.length>0?<section className="pdp-rl-extra"><h2>{t("Đã xem gần đây","Recently viewed")}</h2><div className="pdp-rl-recent">{recent.map(item=><Link key={item.slug} href={`/products/${encodeURIComponent(item.slug)}`}><img src={optimizedImage(item.imageUrl,480)} alt={item.name} loading="lazy"/><h3>{item.name}</h3><span>{item.price?money(item.price):t("Liên hệ","Contact us")}</span></Link>)}</div></section>:null}
        {sticky&&stickyVisible&&!drawer&&!cartOpen?<div className="pdp-rl-sticky"><button type="button" disabled={!productHasStock} onClick={stickyAdd}>{productHasStock?t("THÊM VÀO GIỎ","ADD TO BAG"):t("HẾT HÀNG","OUT OF STOCK")}</button></div>:null}
      </main>

      <DetailDrawer language={language} kind={drawer} onClose={()=>setDrawer(null)} product={product} detail={detail} sizes={sizes} selectedColor={selectedColor} sku={selectedVariant?.sku || ""} width={options.drawerWidth}/>

      <div className={`ts-cart ${cartOpen ? "is-open" : ""}`}>
        <button
          className="ts-cart-backdrop"
          type="button"
          aria-label={t("Đóng giỏ hàng","Close shopping bag")}
          onClick={() => setCartOpen(false)}
        />
        <aside className="ts-cart-panel">
          <header>
            <h2>{t("Giỏ hàng","Shopping bag")}</h2>
            <button type="button" onClick={() => setCartOpen(false)}>
              ×
            </button>
          </header>

          <div className="ts-cart-body">
            {!cart.length ? (
              <div className="ts-cart-empty">{t("Chưa có sản phẩm nào.","Your bag is empty.")}</div>
            ) : (
              cart.map((item, index) => (
                <article
                  className="ts-cart-item"
                  key={`${item.variantId}-${index}`}
                >
                  <div className="ts-cart-item-image">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} />
                    ) : null}
                  </div>
                  <div className="ts-cart-item-info">
                    <Link href={`/products/${item.slug}`}>
                      {item.name}
                    </Link>
                    <p>
                      {item.color}
                      {item.size ? ` / ${item.size}` : ""}
                    </p>
                    <div>
                      <span>SL {item.qty}</span>
                      <strong>{money(item.price * item.qty)}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCartItem(index)}
                    >
                      {t("Xóa","Remove")}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <footer>
            <div>
              <span>{t("Tạm tính","Subtotal")}</span>
              <strong>{money(cartTotal)}</strong>
            </div>
            <Link className="pdp-checkout-link" href="/cart">{t("THANH TOÁN","CHECKOUT")}</Link>
          </footer>
        </aside>
      </div>
    </>
  );
}


// Plain text only: keep one item per line for product details, without injecting HTML.
function ProductDetailNotes({text}: {text: string}) {
  const lines = detailLines(text);
  return <ul className="pdp-detail-bullets">{lines.map((line,i)=><li key={i}>{line}</li>)}</ul>;
}

// Apply delivery transformations only to versioned, unsigned Cloudinary image URLs.
function optimizedImage(url: string, width: number) {
  try {
    const u = new URL(url);
    if (u.hostname !== "res.cloudinary.com" || u.protocol !== "https:" || !/\/image\/upload\/v\d+\//.test(u.pathname) || u.searchParams.has("__cld_token__") || u.searchParams.has("signature")) return url;
    u.pathname = u.pathname.replace(/\/image\/upload\/(v\d+\/)/, `/image/upload/c_limit,w_${width},f_auto,q_auto:good/$1`);
    return u.toString();
  } catch { return url; }
}
function imageSrcSet(url: string, widths: number[]) {
  return optimizedImage(url,widths[0])===url ? undefined : widths.map(width=>`${optimizedImage(url,width)} ${width}w`).join(", ");
}
function DetailImage({image,name,index,priority=false,hero=false}:{image:{url:string;alt:string};name:string;index:number;priority?:boolean;hero?:boolean}) {
  const [failed,setFailed]=useState(false);
  return <img src={failed?image.url:optimizedImage(image.url,hero?1200:800)} srcSet={failed?undefined:imageSrcSet(image.url,[480,640,800,1200,1600])} sizes={hero?"(max-width: 900px) 100vw, 65vw":"(max-width: 640px) 90vw, (max-width: 900px) 65vw, 55vw"} alt={image.alt||`${name} – ${index+1}`} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" onError={()=>setFailed(true)}/>;
}

function DetailDrawer({language,kind,onClose,product,detail,sizes,selectedColor,sku,width}: {
  language:DetailLanguage;
  kind: "size"|"material"|"specifications"|"shipping"|null;
  onClose:()=>void; product:Product; detail:ProductDetailContent; sizes:string[]; selectedColor:string; sku:string; width:number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [unit,setUnit]=useState<"CM"|"IN">("CM");
  useEffect(()=>{
    const element=dialog.current;
    if (!element) return;
    if(kind && !element.open) element.showModal();
    if(!kind && element.open) element.close();
  },[kind]);
  const table=parseMeasurements(detail.measurements||"");
  const guide=product.detailInfo?.sizeGuide;
  const convert=(cell:string)=>unit==="IN"&&/^\d+(?:[.,]\d+)?$/.test(cell)?(Number(cell.replace(",","."))/2.54).toFixed(1):cell;
  const t=(vi:string,en:string)=>language==="en"?en:vi;
  const title=kind==="size"?t("Kích thước sản phẩm","Product measurements"):kind==="material"?t("Chất liệu, cách chăm sóc & nguồn gốc","Material, care & origin"):kind==="specifications"?t("Thông số sản phẩm","Product details"):t("Giao hàng, đổi và trả hàng","Shipping & returns");
  return <dialog ref={dialog} className="pdp-detail-dialog" style={{"--drawer-width":`${width}px`} as CSSProperties} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-labelledby="pdp-drawer-title">
    <div className="pdp-drawer-inner"><header><h2 id="pdp-drawer-title">{title}</h2><button type="button" onClick={onClose} aria-label={t("Đóng","Close")}>×</button></header>
      <div className="pdp-drawer-body">
        {kind==="size"?<><p className="pdp-multiline">{product.detailInfo?.fit ?? detail.fit ?? ""}</p>{guide?<><p>{t("Số đo sản phẩm, không phải số đo cơ thể. Rộng trải phẳng × 2 là vòng tương ứng của sản phẩm.","Garment measurements, not body measurements. Double the flat width for the garment circumference.")}</p><div className="pdp-unit"><button type="button" aria-pressed={unit==="CM"} onClick={()=>setUnit("CM")}>CM</button><button type="button" aria-pressed={unit==="IN"} onClick={()=>setUnit("IN")}>INCH</button></div><div className="pdp-measure-scroll"><table><thead><tr><th>Size</th>{guide.measurements.map((m,i)=><th key={i}>{m.label}<small style={{display:"block",fontWeight:400}}>{m.kind==="FLAT"?t("Trải phẳng","Laid flat"):m.kind==="CIRCUMFERENCE"?t("Vòng","Circumference"):t("Dài","Length")}</small></th>)}</tr></thead><tbody>{guide.sizes.map(s=><tr key={s}><th scope="row">{s}</th>{guide.measurements.map((m,i)=><td key={i}>{displayMeasurement(sizeValue(guide,s,m),unit)}</td>)}</tr>)}</tbody></table></div>{guide.note?<p className="pdp-multiline">{guide.note}</p>:null}</>:table?<><div className="pdp-unit"><button type="button" aria-pressed={unit==="CM"} onClick={()=>setUnit("CM")}>CM</button><button type="button" aria-pressed={unit==="IN"} onClick={()=>setUnit("IN")}>INCH</button></div><div className="pdp-measure-scroll"><table><thead><tr>{table.headers.map((cell,i)=><th key={i}>{cell}</th>)}</tr></thead><tbody>{table.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>j===0?<th scope="row" key={j}>{cell}</th>:<td key={j}>{convert(cell)}</td>)}</tr>)}</tbody></table></div></>:<p>{t("Chưa cập nhật bảng số đo chi tiết.","Detailed measurements are not available yet.")}{sizes.length?` ${t("Size hiện có","Available sizes")}: ${sizes.join(", ")}.`:""}</p>}</>:null}
        {kind==="material"?<>{detail.material?<section><h3>Chất liệu</h3><p className="pdp-multiline">{detail.material}</p></section>:null}{detail.care?<section><h3>{t("Chăm sóc","Care")}</h3><p className="pdp-multiline">{detail.care}</p></section>:null}{detail.origin?<section><h3>{t("Nguồn gốc","Origin")}</h3><p className="pdp-multiline">{detail.origin}</p></section>:null}{!detail.material&&!detail.care&&!detail.origin?<p>{t("Thông tin chất liệu và chăm sóc đang được cập nhật.","Material and care information will be available soon.")}</p>:null}</>:null}
        {kind==="specifications"?<><dl className="ts-pdp-spec-list">{sku?<><dt>SKU</dt><dd>{sku}</dd></>:null}{product.category?<><dt>{t("Danh mục","Category")}</dt><dd>{product.category}</dd></>:null}{selectedColor?<><dt>{t("Màu","Color")}</dt><dd>{selectedColor}</dd></>:null}{sizes.length?<><dt>Size</dt><dd>{sizes.join(", ")}</dd></>:null}</dl>{product.description?<p className="pdp-multiline">{stripHtml(product.description)}</p>:null}</>:null}
        {kind==="shipping"?<p>{t("Vui lòng liên hệ The 1970 để được tư vấn về giao hàng và chính sách đổi trả hiện hành.","Please contact The 1970 for shipping and return information.")}</p>:null}
      </div>
    </div>
  </dialog>;
}


function StyleWith({products,language}: {products: Product[];language:DetailLanguage}) {
  const t=(vi:string,en:string)=>language==="en"?en:vi;
  const [page, setPage] = useState(0);
  const pageSize = 3;
  const pages = Math.min(3,Math.ceil(products.length / pageSize));
  const current = Math.min(page, pages - 1);

  return <section className="pdp-style-with" aria-label={t("Gợi ý phối đồ","Style it with")}>
    <div className="pdp-style-heading">
      <h2>{t("Gợi ý phối đồ","Style it with")}</h2>
      <div className="pdp-style-controls">
        <button type="button" aria-label={t("Nhóm phối đồ trước","Previous outfit suggestions")} disabled={current===0} onClick={()=>setPage(current-1)}>‹</button>
        <span aria-live="polite">{current+1} / {pages}</span>
        <button type="button" aria-label={t("Nhóm phối đồ tiếp theo","Next outfit suggestions")} disabled={current===pages-1} onClick={()=>setPage(current+1)}>›</button>
      </div>
    </div>
    <ul className="pdp-style-list">
      {products.slice(current*pageSize,(current+1)*pageSize).map(item=>{
        const prices=item.variants.map(variant=>variant.price).filter(price=>price>0);
        return <li key={item.id}><Link href={`/products/${encodeURIComponent(item.slug)}`}>
          {item.imageUrl ? <img src={optimizedImage(item.imageUrl,480)} alt="" loading="lazy" decoding="async"/> : null}
          <span className="pdp-style-copy"><strong>{item.name}</strong><span>{prices.length ? money(Math.min(...prices)) : t("Liên hệ","Contact us")}</span></span>
        </Link></li>;
      })}
    </ul>
  </section>;
}
