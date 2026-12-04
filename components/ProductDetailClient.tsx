"use client";

import Link from "next/link";
import ProductSpin360, {hasSpin360, type Spin360} from "@/components/ProductSpin360";
// Load the full PDP stylesheet wherever this component is mounted.
import "../app/products/[slug]/product-detail.css";
import "./product-detail-refined.css";
import "./product-detail-rl.css";
import RLGallery from "./RLGallery";
import {sizeValue,displayMeasurement,type ProductDetailInfo} from "@/lib/size-guide";
import { useEffect, useMemo, useState, useRef, type CSSProperties } from "react";
import { DEFAULT_DETAIL_OPTIONS, parseMeasurements, type ProductDetailOptions, type ProductDetailContent } from "@/lib/product-detail-layout";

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
  options = DEFAULT_DETAIL_OPTIONS,
  detail = {},
  mix = [],
}: {
  product: Product;
  related?: Product[];
  options?: ProductDetailOptions;
  detail?: ProductDetailContent;
  mix?: Product[];
}) {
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
  const rl = options.layout === "RL";
  const editorial = options.layout === "ZARA";
  const swipe = options.mobileGallery === "SWIPE" || (options.mobileGallery !== "LEGACY" && rl);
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
    "--pdp-width": `${options.maxWidth}px`, "--pdp-hero": `${options.heroWidth}%`, "--pdp-gap": `${options.gap}px`,
    "--pdp-cols": options.imageColumns, "--pdp-ratio": options.imageRatio === "SQUARE" ? "1 / 1" : options.imageRatio === "PORTRAIT" ? "4 / 5" : "auto",
    "--pdp-title": `${options.titleSize}px`, "--pdp-font": options.font === "SERIF" ? "Georgia, serif" : "Arial, Helvetica, sans-serif",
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

  const descriptionText =
    stripHtml(product.shortDescription || product.description || "");
  const fullDescription = stripHtml(product.description || "");
  // Use existing saved product content first, with the older CMS fields as fallback.
  const materialText = product.detailInfo?.material?.trim() || detail.material?.trim() || "";
  const fitText = product.detailInfo?.fit?.trim() || detail.fit?.trim() || "";
  const careText = product.detailInfo?.care?.trim() || detail.care?.trim() || "";
  const originText = product.detailInfo?.origin?.trim() || detail.origin?.trim() || "";
  const specificationsText = product.detailInfo?.specifications?.trim() || "";
  const shippingText = product.detailInfo?.shipping?.trim() || "Vui lòng liên hệ The 1970 để được tư vấn về giao hàng và chính sách đổi trả hiện hành.";
  // Prefer the full copy if it already includes the short description.
  const introText = fullDescription && (!descriptionText || fullDescription.includes(descriptionText))
    ? fullDescription : [descriptionText, fullDescription].filter(Boolean).join("\n\n");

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
    if(!selectedVariant || selectedVariant.stock<=0){setMessage("Chọn size còn hàng trước khi thêm vào giỏ.");document.querySelector(".ts-pdp-size-section")?.scrollIntoView({behavior:"smooth",block:"center"});return;}
    addToCart();
  }
  function addToCart() {
    if (!productHasStock) {
      setMessage("Sản phẩm hiện đã hết hàng.");
      return;
    }

    if (!selectedVariant || selectedVariant.stock <= 0) {
      setMessage("Chọn size còn hàng trước khi thêm vào giỏ.");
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

  function openCart() {
    setCart(readCart());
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
      <main className={`ts-pdp ${editorial ? "pdp-editorial" : "pdp-classic"}${rl?" pdp-rl":""}${images.length>0&&(rl||swipe)?" pdp-has-rl-gallery":""}${swipe&&images.length>0?" pdp-swipe":""}${fullBleed?" pdp-mobile-bleed":""}${(options.relatedSwipe??rl)?" pdp-related-swipe":""}${sticky&&stickyVisible&&!drawer&&!cartOpen?" pdp-sticky-active":""}${options.imageRatio === "NATURAL" ? " pdp-original-ratio" : ""}`} style={layoutStyle}>
        <div className="ts-pdp-shell">
          {(rl||swipe)&&images.length>0?<RLGallery images={images} name={product.name} desktop={rl} mobile={swipe} counter={options.galleryCounter??rl} zoom={options.galleryZoom??rl} ratio={options.imageRatio} spin={product.spin360}/>:null}
          <section className={`ts-pdp-gallery pdp-legacy-gallery${images.length <= 1 ? " pdp-single-image" : ""}`} aria-label="Ảnh sản phẩm">
            {(editorial ? images.slice(0,1) : images).map((image,index)=>(
              <figure className={`ts-pdp-image ts-pdp-image-${(index % 4)+1}${options.imageRatio === "NATURAL" ? " pdp-hero-natural" : ""}`} key={`${image.url}-${index}`}>
                <DetailImage image={image} name={product.name} index={index} priority={index===0} hero={editorial}/>
                {index===0 ? <div className="pdp-spin360-overlay"><ProductSpin360 spin={product.spin360} name={product.name}/></div> : null}
              </figure>
            ))}
            {!images.length?<div className="ts-pdp-image-empty">Chưa có ảnh website <ProductSpin360 spin={product.spin360} name={product.name}/></div>:null}
          </section>

          <aside className="ts-pdp-info">
            <div className="ts-pdp-sticky">
              <nav className="ts-pdp-breadcrumb" aria-label="Breadcrumb">
                <Link href="/">Trang chủ</Link>
                <span>/</span>
                <Link href="/collections/all">
                  {product.category || "Sản phẩm"}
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
                    {displayPrice > 0 ? money(displayPrice) : "Liên hệ"}
                  </strong>
                  {comparePrice > displayPrice && displayPrice > 0 ? (
                    <del>{money(comparePrice)}</del>
                  ) : null}
                </div>
              </div>

              {hasSpin360(product.spin360) ? (
                <div style={{ margin: "0 0 18px", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <ProductSpin360 spin={product.spin360} name={product.name} label="Xem sản phẩm 360°" />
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
                          title={`${color}${available ? "" : " — Hết hàng"}`}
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
                      Hướng dẫn chọn size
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
                    aria-label="Giảm số lượng"
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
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
                  {productHasStock ? "THÊM VÀO GIỎ" : "HẾT HÀNG"}
                </button>
              </div>

              <div className="ts-pdp-benefits">
                <div>
                  <span>✓</span>
                  <p>Hỗ trợ đổi size theo chính sách The 1970</p>
                </div>
                <div>
                  <span>✓</span>
                  <p>Giao hàng toàn quốc</p>
                </div>
                <div>
                  <span>✓</span>
                  <p>Tư vấn size trước khi đặt hàng</p>
                </div>
              </div>

              {!rl && (options.mixEnabled??true) && mix.length ? <section className="pdp-complete-look"><h3>Hoàn thiện phong cách của bạn</h3><div className="pdp-mix-strip">{mix.map(item=><Link href={`/products/${item.slug}`} key={item.id} title={item.name}>{item.imageUrl?<img loading="lazy" decoding="async" src={optimizedImage(item.imageUrl,240)} alt={item.name}/>:null}<span>{item.name}</span></Link>)}</div></section>:null}
              <div className="pdp-inline-details">
                {introText ? <p className="pdp-product-intro">{introText}</p> : null}
                {materialText ? (
                  <section className="pdp-copy-section">
                    <h3>Chất liệu</h3>
                    <p>{materialText}</p>
                  </section>
                ) : null}
                <section className="pdp-copy-section">
                  <h3>Chi tiết sản phẩm</h3>
                  {specificationsText ? <ProductDetailNotes text={specificationsText}/> : null}
                  {fitText ? <p><strong>Phom dáng: </strong>{fitText}</p> : null}
                  {careText ? <p><strong>Cách chăm sóc: </strong>{careText}</p> : null}
                  {originText ? <p><strong>Nguồn gốc: </strong>{originText}</p> : null}
                  <dl className="ts-pdp-spec-list pdp-product-facts">
                    {selectedVariant?.sku ? <><dt>SKU</dt><dd>{selectedVariant.sku}</dd></> : null}
                    {product.category ? <><dt>Danh mục</dt><dd>{product.category}</dd></> : null}
                    {selectedColor ? <><dt>Màu sắc</dt><dd>{selectedColor}</dd></> : null}
                    {sizes.length ? <><dt>Size</dt><dd>{sizes.join(", ")}</dd></> : null}
                  </dl>
                </section>
                <details className="pdp-shipping-inline">
                  <summary>Giao hàng &amp; đổi trả</summary>
                  <div className="pdp-shipping-content">
                    <p>{shippingText}</p>
                  </div>
                </details>
              </div>

              <button
                type="button"
                className="ts-pdp-cart-link"
                onClick={openCart}
              >
                Xem giỏ hàng
              </button>
            </div>
          </aside>
        </div>

        {editorial && images.length>1 ? <section className={`pdp-editorial-images ${options.imageRatio==="NATURAL"?"pdp-natural":""}`} aria-label="Ảnh chi tiết sản phẩm">{images.slice(1).map((image,index)=><figure key={`${image.url}-${index}`}><DetailImage image={image} name={product.name} index={index+1}/></figure>)}</section>:null}

        {(options.productVideoEnabled??rl)&&detail.videoUrl&&/^https:\/\//i.test(detail.videoUrl)?<section className="pdp-rl-extra"><h2>Khám phá sản phẩm</h2><video src={detail.videoUrl} controls playsInline preload="metadata" /></section>:null}
        {rl&&(options.mixEnabled??true)&&mix.length>0?<section className="pdp-rl-extra"><h2>Hoàn thiện phong cách</h2><div className="pdp-rl-mix">{mix.map(item=><Link href={`/products/${item.slug}`} key={item.id}><img src={optimizedImage(item.imageUrl,480)} alt={item.name} loading="lazy"/><div><h3>{item.name}</h3><span>{item.variants.some(v=>v.price>0)?money(Math.min(...item.variants.filter(v=>v.price>0).map(v=>v.price))):"Liên hệ"}</span><p>Xem sản phẩm →</p></div></Link>)}</div></section>:null}
        {options.relatedEnabled && related.length ? (
          <section className="ts-pdp-related">
            <div className="ts-pdp-related-head">
              <h2>Có thể bạn quan tâm</h2>
              <Link href="/collections/all">Xem tất cả</Link>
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
                          Hết hàng
                        </span>
                      ) : null}
                    </div>

                    <div className="ts-pdp-related-info">
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.variants.find((v) => v.color)?.color || item.category}</p>
                      </div>
                      <strong>{price ? money(price) : "Liên hệ"}</strong>
                    </div>
                    </Link>
                    <div className="spin360-related-trigger"><ProductSpin360 spin={item.spin360} name={item.name} compact/></div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
        {(options.recentEnabled??rl)&&recent.length>0?<section className="pdp-rl-extra"><h2>Đã xem gần đây</h2><div className="pdp-rl-recent">{recent.map(item=><Link key={item.slug} href={`/products/${encodeURIComponent(item.slug)}`}><img src={optimizedImage(item.imageUrl,480)} alt={item.name} loading="lazy"/><h3>{item.name}</h3><span>{item.price?money(item.price):"Liên hệ"}</span></Link>)}</div></section>:null}
        {sticky&&stickyVisible&&!drawer&&!cartOpen?<div className="pdp-rl-sticky"><button type="button" disabled={!productHasStock} onClick={stickyAdd}>{productHasStock?"THÊM VÀO GIỎ":"HẾT HÀNG"}</button></div>:null}
      </main>

      <DetailDrawer kind={drawer} onClose={()=>setDrawer(null)} product={product} detail={detail} sizes={sizes} selectedColor={selectedColor} sku={selectedVariant?.sku || ""} width={options.drawerWidth}/>

      <div className={`ts-cart ${cartOpen ? "is-open" : ""}`}>
        <button
          className="ts-cart-backdrop"
          type="button"
          aria-label="Đóng giỏ hàng"
          onClick={() => setCartOpen(false)}
        />
        <aside className="ts-cart-panel">
          <header>
            <h2>Giỏ hàng</h2>
            <button type="button" onClick={() => setCartOpen(false)}>
              ×
            </button>
          </header>

          <div className="ts-cart-body">
            {!cart.length ? (
              <div className="ts-cart-empty">Chưa có sản phẩm nào.</div>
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
                      Xóa
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <footer>
            <div>
              <span>Tạm tính</span>
              <strong>{money(cartTotal)}</strong>
            </div>
            <Link className="pdp-checkout-link" href="/cart">THANH TOÁN</Link>
          </footer>
        </aside>
      </div>
    </>
  );
}


// Plain text only: keep one item per line for product details, without injecting HTML.
function ProductDetailNotes({text}: {text: string}) {
  const lines = text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if (lines.length <= 1) return <p>{text}</p>;
  return <ul className="pdp-detail-bullets">{lines.map((line,i)=><li key={i}>{line.replace(/^[-•*]\s+/, "")}</li>)}</ul>;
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

function DetailDrawer({kind,onClose,product,detail,sizes,selectedColor,sku,width}: {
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
  const title=kind==="size"?"Kích thước sản phẩm":kind==="material"?"Chất liệu, cách chăm sóc & nguồn gốc":kind==="specifications"?"Thông số sản phẩm":"Giao hàng, đổi và trả hàng";
  return <dialog ref={dialog} className="pdp-detail-dialog" style={{"--drawer-width":`${width}px`} as CSSProperties} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-labelledby="pdp-drawer-title">
    <div className="pdp-drawer-inner"><header><h2 id="pdp-drawer-title">{title}</h2><button type="button" onClick={onClose} aria-label="Đóng">×</button></header>
      <div className="pdp-drawer-body">
        {kind==="size"?<><p className="pdp-multiline">{product.detailInfo?.fit ?? detail.fit ?? ""}</p>{guide?<><p>Số đo sản phẩm, không phải số đo cơ thể. Rộng trải phẳng × 2 là vòng tương ứng của sản phẩm.</p><div className="pdp-unit"><button type="button" aria-pressed={unit==="CM"} onClick={()=>setUnit("CM")}>CM</button><button type="button" aria-pressed={unit==="IN"} onClick={()=>setUnit("IN")}>INCH</button></div><div className="pdp-measure-scroll"><table><thead><tr><th>Size</th>{guide.measurements.map((m,i)=><th key={i}>{m.label}<small style={{display:"block",fontWeight:400}}>{m.kind==="FLAT"?"Trải phẳng":m.kind==="CIRCUMFERENCE"?"Vòng":"Dài"}</small></th>)}</tr></thead><tbody>{guide.sizes.map(s=><tr key={s}><th scope="row">{s}</th>{guide.measurements.map((m,i)=><td key={i}>{displayMeasurement(sizeValue(guide,s,m),unit)}</td>)}</tr>)}</tbody></table></div>{guide.note?<p className="pdp-multiline">{guide.note}</p>:null}</>:table?<><div className="pdp-unit"><button type="button" aria-pressed={unit==="CM"} onClick={()=>setUnit("CM")}>CM</button><button type="button" aria-pressed={unit==="IN"} onClick={()=>setUnit("IN")}>INCH</button></div><div className="pdp-measure-scroll"><table><thead><tr>{table.headers.map((cell,i)=><th key={i}>{cell}</th>)}</tr></thead><tbody>{table.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>j===0?<th scope="row" key={j}>{cell}</th>:<td key={j}>{convert(cell)}</td>)}</tr>)}</tbody></table></div></>:<p>Chưa cập nhật bảng số đo chi tiết.{sizes.length?` Size hiện có: ${sizes.join(", ")}.`:""}</p>}</>:null}
        {kind==="material"?<>{detail.material?<section><h3>Chất liệu</h3><p className="pdp-multiline">{detail.material}</p></section>:null}{detail.care?<section><h3>Chăm sóc</h3><p className="pdp-multiline">{detail.care}</p></section>:null}{detail.origin?<section><h3>Nguồn gốc</h3><p className="pdp-multiline">{detail.origin}</p></section>:null}{!detail.material&&!detail.care&&!detail.origin?<p>Thông tin chất liệu và chăm sóc đang được cập nhật.</p>:null}</>:null}
        {kind==="specifications"?<><dl className="ts-pdp-spec-list">{sku?<><dt>SKU</dt><dd>{sku}</dd></>:null}{product.category?<><dt>Danh mục</dt><dd>{product.category}</dd></>:null}{selectedColor?<><dt>Màu</dt><dd>{selectedColor}</dd></>:null}{sizes.length?<><dt>Size</dt><dd>{sizes.join(", ")}</dd></>:null}</dl>{product.description?<p className="pdp-multiline">{stripHtml(product.description)}</p>:null}</>:null}
        {kind==="shipping"?<p>Vui lòng liên hệ The 1970 để được tư vấn về giao hàng và chính sách đổi trả hiện hành.</p>:null}
      </div>
    </div>
  </dialog>;
}
