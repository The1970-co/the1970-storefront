"use client";

import Link from "next/link";
import MegaPromoCarousel, { type MegaPromo } from "./MegaPromoCarousel";
import { normalizePromoFields, promoMedia, promoLink } from "./menu-promo-model";
import { LANGUAGE_COOKIE, type StorefrontLanguage } from "@/lib/storefront-language";
import { usePathname } from "next/navigation";
import {
  type CSSProperties,
  type FocusEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type NavLink = {
  id: string;
  labelVi: string;
  labelEn?: string;
  link: string;
  enabled: boolean;
};

type NavColumn = {
  id: string;
  titleVi: string;
  titleEn?: string;
  links: NavLink[];
};

type NavPromo = MegaPromo;

type NavigationSettings = {
  menuFontFamily: "SERIF" | "SANS";
  menuFontSize: number;
  menuGap: number;
  megaMenuHeightVh: number;
  megaOverlayOpacity: number;
  headerSticky: boolean;
  announcementEnabled: boolean;
  announcementTextVi: string;
  announcementLink: string;
  siteBackgroundColor: string;
  headerLogoUrl: string;
  headerLogoWidth: number;
  headerLogoAlign: "LEFT" | "CENTER" | "RIGHT";
  headerLayout: "INLINE" | "STACKED";
  headerBrandHeight: number;
  headerBrandTop: number;
  headerBrandMobileTop: number;
  headerMenuHeight: number;
  headerRowGap: number;
  headerMaxWidth: number;
  headerMobileHeight: number;
};

type NavItem = {
  id: string;
  enabled: boolean;
  type: "LINK" | "MEGA";
  labelVi: string;
  labelEn?: string;
  link: string;
  columns: NavColumn[];
  promos: NavPromo[];
};

type NavigationConfig = {
  version: number;
  settings: NavigationSettings;
  items: NavItem[];
};

type PublicWebsiteSettings = {
  cartEnabled: boolean;
};

const DEFAULT_NAV_SETTINGS: NavigationSettings = {
  menuFontFamily: "SERIF",
  menuFontSize: 12,
  menuGap: 28,
  megaMenuHeightVh: 48,
  megaOverlayOpacity: 0.28,
  headerSticky: true,
  announcementEnabled: true,
  announcementTextVi: "THE 1970 — EST. 2015",
  announcementLink: "",
  siteBackgroundColor: "#F4EFE7",
  headerLogoUrl: "",
  headerLogoWidth: 118,
  headerLogoAlign: "LEFT",
  headerLayout: "INLINE",
  headerBrandHeight: 100,
  headerBrandTop: 0,
  headerBrandMobileTop: 0,
  headerMenuHeight: 48,
  headerRowGap: 8,
  headerMaxWidth: 1540,
  headerMobileHeight: 62,
};

const FALLBACK_NAVIGATION: NavigationConfig = {
  version: 2,
  settings: DEFAULT_NAV_SETTINGS,
  items: [
    {
      id: "shirts",
      enabled: true,
      type: "MEGA",
      labelVi: "Sơ mi",
      labelEn: "Shirts",
      link: "/collections/shirts",
      columns: [
        {
          id: "shirts-category",
          titleVi: "Sơ mi",
          titleEn: "Shirts",
          links: [
            {
              id: "shirts-all",
              labelVi: "Tất cả sơ mi",
              labelEn: "All Shirts",
              link: "/collections/shirts",
              enabled: true,
            },
            {
              id: "shirts-oxford",
              labelVi: "Oxford",
              labelEn: "Oxfords",
              link: "/collections/shirts",
              enabled: true,
            },
            {
              id: "shirts-flannel",
              labelVi: "Flannel",
              labelEn: "Flannels",
              link: "/collections/shirts",
              enabled: true,
            },
          ],
        },
        {
          id: "shirts-edit",
          titleVi: "Khám phá",
          titleEn: "Explore",
          links: [
            {
              id: "shirts-new",
              labelVi: "Hàng mới",
              labelEn: "New Arrivals",
              link: "/collections/all",
              enabled: true,
            },
            {
              id: "shirts-best",
              labelVi: "Bán chạy",
              labelEn: "Best Sellers",
              link: "/collections/all",
              enabled: true,
            },
          ],
        },
      ],
      promos: [
        {
          id: "shirts-promo-1",
          enabled: true,
          imageUrl:
            "https://cdn0199.cdn4s.com/media/861%20v%C3%A0ng%208.jpg",
          titleVi: "Sơ mi The 1970",
          titleEn: "The 1970 Shirts",
          link: "/collections/shirts",
        },
        {
          id: "shirts-promo-2",
          enabled: true,
          imageUrl:
            "https://cdn0199.cdn4s.com/media/3e12438546111e95cdfb901fd723bd8b.jpg",
          titleVi: "Hàng mới",
          titleEn: "New Arrivals",
          link: "/collections/all",
        },
      ],
    },
    {
      id: "tshirts",
      enabled: true,
      type: "LINK",
      labelVi: "Áo phông",
      labelEn: "T-Shirts",
      link: "/collections/t-shirts",
      columns: [],
      promos: [],
    },
    {
      id: "pants",
      enabled: true,
      type: "LINK",
      labelVi: "Quần",
      labelEn: "Bottoms",
      link: "/collections/pants",
      columns: [],
      promos: [],
    },
    {
      id: "new",
      enabled: true,
      type: "LINK",
      labelVi: "Hàng mới",
      labelEn: "New Arrivals",
      link: "/collections/all",
      columns: [],
      promos: [],
    },
    {
      id: "collections",
      enabled: true,
      type: "LINK",
      labelVi: "Bộ sưu tập",
      labelEn: "Collections",
      link: "/collections/all",
      columns: [],
      promos: [],
    },
    {
      id: "accessories",
      enabled: true,
      type: "LINK",
      labelVi: "Phụ kiện",
      labelEn: "Accessories",
      link: "/collections/accessories",
      columns: [],
      promos: [],
    },
  ],
};

const CART_KEY = "the1970_cart";


function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeBackground(value: unknown) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toUpperCase() : DEFAULT_NAV_SETTINGS.siteBackgroundColor;
}
function themeForeground(hex: string) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = rgb.map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2] > .179 ? "#1D1C19" : "#FFFFFF";
}

function normalizeNavigation(raw: any): NavigationConfig {
  const rawSettings = raw?.settings || {};

  const settings: NavigationSettings = {
    siteBackgroundColor: normalizeBackground(rawSettings.siteBackgroundColor),
    menuFontFamily:
      rawSettings.menuFontFamily === "SANS" ? "SANS" : "SERIF",
    menuFontSize: clampNumber(
      rawSettings.menuFontSize,
      10,
      18,
      DEFAULT_NAV_SETTINGS.menuFontSize,
    ),
    menuGap: clampNumber(
      rawSettings.menuGap,
      12,
      60,
      DEFAULT_NAV_SETTINGS.menuGap,
    ),
    megaMenuHeightVh: clampNumber(
      rawSettings.megaMenuHeightVh,
      35,
      65,
      DEFAULT_NAV_SETTINGS.megaMenuHeightVh,
    ),
    megaOverlayOpacity: clampNumber(
      rawSettings.megaOverlayOpacity,
      0,
      0.7,
      DEFAULT_NAV_SETTINGS.megaOverlayOpacity,
    ),
    headerSticky:
      typeof rawSettings.headerSticky === "boolean"
        ? rawSettings.headerSticky
        : DEFAULT_NAV_SETTINGS.headerSticky,
    announcementEnabled:
      typeof rawSettings.announcementEnabled === "boolean"
        ? rawSettings.announcementEnabled
        : DEFAULT_NAV_SETTINGS.announcementEnabled,
    announcementTextVi:
      String(
        rawSettings.announcementTextVi ??
          DEFAULT_NAV_SETTINGS.announcementTextVi,
      ).trim() || DEFAULT_NAV_SETTINGS.announcementTextVi,
    announcementLink: String(rawSettings.announcementLink || "").trim(),
      headerLayout: rawSettings.headerLayout === "STACKED" ? "STACKED" : "INLINE",
      headerBrandTop: clampNumber(rawSettings.headerBrandTop??0,0,150,0),
      headerBrandMobileTop: clampNumber(rawSettings.headerBrandMobileTop??0,0,100,0),
      headerBrandHeight: clampNumber(rawSettings.headerBrandHeight ?? DEFAULT_NAV_SETTINGS.headerBrandHeight, 64, 200, DEFAULT_NAV_SETTINGS.headerBrandHeight),
      headerMenuHeight: clampNumber(rawSettings.headerMenuHeight ?? DEFAULT_NAV_SETTINGS.headerMenuHeight, 32, 100, DEFAULT_NAV_SETTINGS.headerMenuHeight),
      headerRowGap: clampNumber(rawSettings.headerRowGap ?? DEFAULT_NAV_SETTINGS.headerRowGap, 0, 48, DEFAULT_NAV_SETTINGS.headerRowGap),
      headerMaxWidth: clampNumber(rawSettings.headerMaxWidth ?? DEFAULT_NAV_SETTINGS.headerMaxWidth, 900, 2400, DEFAULT_NAV_SETTINGS.headerMaxWidth),
      headerMobileHeight: clampNumber(rawSettings.headerMobileHeight ?? DEFAULT_NAV_SETTINGS.headerMobileHeight, 54, 100, DEFAULT_NAV_SETTINGS.headerMobileHeight),
    headerLogoUrl: String(rawSettings.headerLogoUrl || "").trim(),
    headerLogoWidth: clampNumber(
      rawSettings.headerLogoWidth,
      40,
      420,
      DEFAULT_NAV_SETTINGS.headerLogoWidth,
    ),
    headerLogoAlign:
      rawSettings.headerLogoAlign === "CENTER"
        ? "CENTER"
        : rawSettings.headerLogoAlign === "RIGHT"
          ? "RIGHT"
          : "LEFT",
  };

  const items = Array.isArray(raw?.items)
    ? raw.items.map((item: any, index: number) => {
        const legacyPromo = item?.promo;
        const rawPromos = Array.isArray(item?.promos)
          ? item.promos
          : legacyPromo
            ? [legacyPromo]
            : [];

        return {
          id: String(item?.id || `menu-${index}`),
          enabled: item?.enabled !== false,
          type: item?.type === "MEGA" ? "MEGA" : "LINK",
          labelVi: String(item?.labelVi || item?.labelEn || "Menu"),
          labelEn: String(item?.labelEn || ""),
          link: String(item?.link || "/"),
          columns: Array.isArray(item?.columns)
            ? item.columns.map((column: any, columnIndex: number) => ({
                id: String(column?.id || `column-${index}-${columnIndex}`),
                titleVi: String(column?.titleVi || column?.titleEn || ""),
                titleEn: String(column?.titleEn || ""),
                links: Array.isArray(column?.links)
                  ? column.links.map((link: any, linkIndex: number) => ({
                      id: String(
                        link?.id ||
                          `link-${index}-${columnIndex}-${linkIndex}`,
                      ),
                      labelVi: String(link?.labelVi || link?.labelEn || ""),
                      labelEn: String(link?.labelEn || ""),
                      link: String(link?.link || "/"),
                      enabled: link?.enabled !== false,
                    }))
                  : [],
              }))
            : [],
          promos: rawPromos
            .map((promo: any, promoIndex: number) => ({
              id: String(promo?.id || `promo-${index}-${promoIndex}`),
              enabled: promo?.enabled !== false,
              ...normalizePromoFields(promo),
              imageUrl: promoMedia(promo?.imageUrl),
              titleVi: String(
                promo?.titleVi || promo?.titleEn || "",
              ),
              titleEn: String(promo?.titleEn || ""),
              link: promoLink(promo?.link) || promoLink(item?.link) || "/",
            })),
        } satisfies NavItem;
      })
    : [];

  return {
    version: Number(raw?.version || 2),
    settings,
    items: items.length ? items : FALLBACK_NAVIGATION.items,
  };
}

function readCartCount() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce(
      (sum, item) => sum + Math.max(0, Number(item?.qty || 0)),
      0,
    );
  } catch {
    return 0;
  }
}

function isCurrentPath(pathname: string, href: string) {
  if (!href || href === "/") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const EN_MENU: Record<string,string> = {
  "áo phông":"T-shirts", "sơ mi":"Shirts", "quần":"Pants", "áo khoác":"Jackets",
  "phụ kiện":"Accessories", "áo blazer, suit":"Blazers & Suits", "áo len":"Knitwear",
  "giày":"Shoes", "balo, túi xách":"Bags & Backpacks",
};

export default function SiteHeader({language="vi"}:{language?:StorefrontLanguage}) {
  const english=language==="en";
  const t=(vi:string,en:string)=>english?en:vi;
  const navLabel=(vi:string,en:string="")=>{
    if(!english)return vi||en;
    const label=en.trim();
    const fallback=EN_MENU[vi.trim().toLowerCase()];
    return label && label.toLowerCase()!=="new menu" ? label : fallback||vi||label;
  };
  function switchLanguage(){
    const next=english?"vi":"en";
    document.cookie=`${LANGUAGE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol==="https:"?"; Secure":""}`;
    const url=new URL(window.location.href);
    url.searchParams.delete("lang");
    window.location.replace(url.toString());
  }
  const pathname = usePathname();
  const rootRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  const [navigation, setNavigation] =
    useState<NavigationConfig>(FALLBACK_NAVIGATION);
  const [websiteSettings, setWebsiteSettings] =
    useState<PublicWebsiteSettings>({ cartEnabled: false });
  const [openId, setOpenId] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [previewBackground, setPreviewBackground] = useState<string | null>(null);
  const surface = previewBackground ?? navigation.settings.siteBackgroundColor;
  const surfaceText = themeForeground(surface);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--the1970-surface", surface);
    root.style.setProperty("--the1970-surface-text", surfaceText);
    return () => {
      root.style.removeProperty("--the1970-surface");
      root.style.removeProperty("--the1970-surface-text");
    };
  }, [surface, surfaceText]);

  useEffect(() => {
    if (window.parent === window || new URLSearchParams(window.location.search).get("themePreview") !== "1") return;
    const allowed = new Set(["https://operations.the1970.co"]);
    if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      allowed.add("http://localhost:3000");
      allowed.add("http://127.0.0.1:3000");
      allowed.add("https://localhost:3000");
      allowed.add("https://127.0.0.1:3000");
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || !allowed.has(event.origin)) return;
      if (event.data?.type !== "THE1970_THEME_PREVIEW" ||
          typeof event.data.color !== "string" || !/^#[0-9a-f]{6}$/i.test(event.data.color)) return;
      setPreviewBackground(normalizeBackground(event.data.color));
    };
    window.addEventListener("message", onMessage);
    // Notify only explicitly trusted origins. No credentials or settings are sent.
    for (const origin of allowed) {
      window.parent.postMessage({ type: "THE1970_THEME_PREVIEW_READY" }, origin);
    }
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    let alive = true;

    // Navigation phải độc lập với Website Settings.
    // Settings lỗi không được phép làm mất menu/logo và rơi về fallback.
    let navRequest = 0;
    function refreshNavigation() {
      const requestId = ++navRequest;
      void fetch("/api/storefront/navigation?market="+ (["the1970.co","www.the1970.co"].includes(window.location.hostname)?"INTERNATIONAL":"VN"), {
        cache: "no-store",
      })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Navigation ${response.status}`);
        }
        return response.json();
      })
      .then((navigationData) => {
        if (!alive) return;
        if (requestId !== navRequest) return;
        setNavigation(normalizeNavigation(navigationData));
      })
      .catch(() => {
        // Chỉ giữ fallback hiện tại nếu navigation thật sự lỗi.
        // Không reset do lỗi của endpoint khác.
      });

    }
    refreshNavigation();
    window.addEventListener("focus", refreshNavigation);

    void fetch("/api/storefront/settings?market="+ (["the1970.co","www.the1970.co"].includes(window.location.hostname)?"INTERNATIONAL":"VN"), {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Settings ${response.status}`);
        }
        return response.json();
      })
      .then((settingsData) => {
        if (!alive) return;
        setWebsiteSettings({
          cartEnabled: Boolean(settingsData?.cartEnabled),
        });
      })
      .catch(() => {
        // Settings lỗi thì giữ default settings,
        // tuyệt đối không tác động tới navigation/logo.
      });

    return () => {
      alive = false;
      window.removeEventListener("focus", refreshNavigation);
    };
  }, []);

  useEffect(() => {
    setCartCount(readCartCount());

    const refresh = () => setCartCount(readCartCount());

    window.addEventListener("storage", refresh);
    window.addEventListener("the1970-cart-updated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("the1970-cart-updated", refresh);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const sync = () => {
      setIsMobile(media.matches);
      setOpenId("");
      setMobileOpen(false);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Mobile drawer is a sibling of the header (not a fixed grid item).
  // Measure the visible viewport in CSS pixels, independent of page content.
  useLayoutEffect(() => {
    if (!isMobile || !mobileOpen) return;
    const header = rootRef.current;
    const drawer = navRef.current;
    const root = document.documentElement;
    if (!header || !drawer) return;
    const viewport = window.visualViewport;
    const updateBounds = () => {
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportHeight = viewport?.height || window.innerHeight;
      const bottom = viewportTop + viewportHeight;
      const top = Math.min(bottom, Math.max(viewportTop, header.getBoundingClientRect().bottom));
      drawer.style.setProperty("--mobile-menu-top", `${top}px`);
      drawer.style.setProperty("--mobile-menu-height", `${Math.max(0, bottom - top)}px`);
    };
    // Do not change html/body overflow or position: iOS sticky header and viewport
    // can jump when the collection page has little/no content.
    const preventOutsideScroll = (event: TouchEvent | WheelEvent) => {
      if (!drawer.contains(event.target as Node) && event.cancelable) event.preventDefault();
    };
    root.classList.add("site-mobile-menu-lock");
    updateBounds();
    drawer.scrollTop = 0;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateBounds);
    observer?.observe(header);
    window.addEventListener("resize", updateBounds);
    window.addEventListener("scroll", updateBounds, { passive: true });
    viewport?.addEventListener("resize", updateBounds);
    viewport?.addEventListener("scroll", updateBounds);
    document.addEventListener("touchmove", preventOutsideScroll, { passive: false });
    document.addEventListener("wheel", preventOutsideScroll, { passive: false });
    return () => {
      root.classList.remove("site-mobile-menu-lock");
      observer?.disconnect();
      window.removeEventListener("resize", updateBounds);
      window.removeEventListener("scroll", updateBounds);
      viewport?.removeEventListener("resize", updateBounds);
      viewport?.removeEventListener("scroll", updateBounds);
      document.removeEventListener("touchmove", preventOutsideScroll);
      document.removeEventListener("wheel", preventOutsideScroll);
    };
  }, [isMobile, mobileOpen]);

  useEffect(() => {
    setOpenId("");
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenId("");
      setMobileOpen(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      const node = rootRef.current;
      if (node && !node.contains(event.target as Node) && !navRef.current?.contains(event.target as Node)) {
        setOpenId("");
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const items = useMemo(
    () => navigation.items.filter((item) => item.enabled !== false),
    [navigation.items],
  );

  const stacked = navigation.settings.headerLayout === "STACKED";
  // Keep sticky product galleries and purchase panels below the taller header.
  useLayoutEffect(() => {
    const header = rootRef.current;
    const root = document.documentElement;
    if (!header || !stacked || !navigation.settings.headerSticky) return;
    const sync = () => root.style.setProperty("--stacked-sticky-header-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
    sync();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
    observer?.observe(header);
    window.addEventListener("resize", sync);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", sync);
      root.style.removeProperty("--stacked-sticky-header-height");
    };
  }, [stacked, navigation.settings.headerSticky]);
  const headerStyle = {
    "--brand-top-gap": `${navigation.settings.headerBrandTop}px`,
    "--brand-mobile-top-gap": `${navigation.settings.headerBrandMobileTop}px`,
    "--brand-row-height": `${navigation.settings.headerBrandHeight}px`,
    "--nav-row-height": `${navigation.settings.headerMenuHeight}px`,
    "--header-row-gap": `${navigation.settings.headerRowGap}px`,
    "--stacked-header-width": `${navigation.settings.headerMaxWidth}px`,
    "--mobile-brand-height": `${navigation.settings.headerMobileHeight}px`,
    "--site-header-bg": surface,
    "--site-header-text": surfaceText,
    "--menu-font-family":
      navigation.settings.menuFontFamily === "SANS"
        ? "Arial, Helvetica, sans-serif"
        : 'Georgia, "Times New Roman", serif',
    "--menu-font-size": `${navigation.settings.menuFontSize}px`,
    "--menu-gap": `${navigation.settings.menuGap}px`,
    "--mega-menu-height": `${navigation.settings.megaMenuHeightVh}vh`,
    "--mega-overlay-opacity": String(navigation.settings.megaOverlayOpacity),
  } as CSSProperties;

  function clearCloseTimer() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    if (isMobile) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenId("");
    }, 110);
  }

  function openMega(id: string) {
    if (isMobile) return;
    clearCloseTimer();
    setOpenId(id);
  }

  function toggleMega(id: string) {
    clearCloseTimer();
    setOpenId((current) => (current === id ? "" : id));
  }

  function closeMenu() {
    clearCloseTimer();
    setOpenId("");
    setMobileOpen(false);
  }

  function onNavBlur(event: FocusEvent<HTMLElement>) {
    if (isMobile) return;
    const next = event.relatedTarget as Node | null;
    if (next && event.currentTarget.contains(next)) return;
    scheduleClose();
  }

  const navigationContent = (
          <nav
            id="site-main-navigation"
            ref={navRef}
            className={isMobile ? "site-mainnav site-mobile-drawer is-mobile-open" : "site-mainnav"}
            style={isMobile ? headerStyle : undefined}
            aria-label={t("Danh mục sản phẩm","Product categories")}
            aria-hidden={isMobile && !mobileOpen ? true : undefined}
            onBlur={onNavBlur}
          >
            {items.map((item) => {
              const active =
                isCurrentPath(pathname, item.link) ||
                item.columns.some((column) =>
                  column.links.some((link) =>
                    isCurrentPath(pathname, link.link),
                  ),
                );

              if (item.type !== "MEGA") {
                return (
                  <Link
                    className={`site-nav-link${active ? " is-active" : ""}`}
                    href={item.link || "/"}
                    key={item.id}
                    onClick={closeMenu}
                  >
                    {navLabel(item.labelVi,item.labelEn)}
                  </Link>
                );
              }

              const open = openId === item.id;
              const promoItems = item.promos
                .filter((promo) => promo.enabled && (promo.mediaType === "video" ? promo.videoUrl : promo.imageUrl));

              return (
                <div
                  className={`site-nav-item has-mega${
                    open ? " is-open" : ""
                  }${active ? " is-active" : ""}`}
                  key={item.id}
                  onMouseEnter={() => openMega(item.id)}
                  onMouseLeave={scheduleClose}
                >
                  <button
                    className="site-nav-link site-nav-button"
                    type="button"
                    aria-expanded={open}
                    aria-controls={`mega-${item.id}`}
                    onClick={() => toggleMega(item.id)}
                    onFocus={() => openMega(item.id)}
                  >
                    <span>{navLabel(item.labelVi,item.labelEn)}</span>
                    <span className="site-nav-caret" aria-hidden="true" />
                  </button>

                  <section
                    id={`mega-${item.id}`}
                    className="site-mega"
                    aria-hidden={!open}
                    onMouseEnter={clearCloseTimer}
                    onMouseLeave={scheduleClose}
                  >
                    <div className="site-mega-inner">
                      <div className="site-mega-copy">
                        <div className="site-mega-heading">
                          <div>
                            <h2>{navLabel(item.labelVi,item.labelEn)}</h2>
                            <Link
                              href={item.link || "/"}
                              onClick={closeMenu}
                            >
                              {t("Xem tất cả","Shop all")} {navLabel(item.labelVi,item.labelEn)}
                            </Link>
                          </div>
                        </div>

                        <div className="site-mega-columns">
                          {item.columns.map((column) => (
                            <div
                              className="site-mega-column"
                              key={column.id}
                            >
                              <h3>{navLabel(column.titleVi,column.titleEn)}</h3>
                              {column.links
                                .filter((link) => link.enabled !== false)
                                .map((link) => (
                                  <Link
                                    href={link.link || "/"}
                                    key={link.id}
                                    onClick={closeMenu}
                                  >
                                    {navLabel(link.labelVi,link.labelEn)}
                                  </Link>
                                ))}
                            </div>
                          ))}
                        </div>
                      </div>

                      {open && promoItems.length > 0 ? <MegaPromoCarousel key={item.id} promos={promoItems} mobile={isMobile} label={navLabel} onNavigate={closeMenu} menuLink={item.link} menuLabel={navLabel(item.labelVi,item.labelEn)} /> : null}
                    </div>
                  </section>
                </div>
              );
            })}
          </nav>
  );

  return (
    <>
      <header
        ref={rootRef}
        className={`site-shell-header${
          navigation.settings.headerSticky ? " is-sticky" : ""
        }${stacked ? " is-stacked" : ""}`}
        style={headerStyle}
      >
        {navigation.settings.announcementEnabled ? (
          <div className="site-announcement">
            {navigation.settings.announcementLink ? (
              <Link href={navigation.settings.announcementLink}>
                {navigation.settings.announcementTextVi}
              </Link>
            ) : (
              <span>{navigation.settings.announcementTextVi}</span>
            )}
          </div>
        ) : null}

        <div className="site-header-row">
          <button
            className="site-mobile-toggle"
            type="button"
            aria-label={mobileOpen ? t("Đóng menu","Close menu") : t("Mở menu","Open menu")}
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? "site-main-navigation" : undefined}
            onClick={() => {
              clearCloseTimer();
              setOpenId("");
              setMobileOpen(!mobileOpen);
            }}
          >
            <span />
            <span />
          </button>

          {stacked ? (
            <Link className="site-stacked-search" href="/collections/all" aria-label={t("Tìm kiếm", "Search")} title={t("Tìm kiếm", "Search")} onClick={closeMenu}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
            </Link>
          ) : null}
          <Link
            className="site-brand"
            href="/"
            aria-label="The 1970"
            onClick={closeMenu}
            style={{
              justifyContent:
                stacked || navigation.settings.headerLogoAlign === "CENTER"
                  ? "center"
                  : navigation.settings.headerLogoAlign === "RIGHT"
                    ? "flex-end"
                    : "flex-start",
            }}
          >
            {navigation.settings.headerLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="site-brand-logo"
                key={navigation.settings.headerLogoUrl}
                src={navigation.settings.headerLogoUrl}
                alt="The 1970"
                style={{
                  display: "block",
                  width: `${navigation.settings.headerLogoWidth}px`,
                  maxWidth: "100%",
                  maxHeight: "64px",
                  objectFit: "contain",
                }}
              />
            ) : (
              "THE 1970"
            )}
          </Link>

          {!isMobile ? navigationContent : null}

          <div className="site-header-actions">
            {!stacked ? <Link href="/collections/all">{t("TÌM KIẾM","SEARCH")}</Link> : null}
            <button type="button" className="site-locale-toggle" style={{background:"none",border:0,padding:0,color:"inherit",font:"inherit",cursor:"pointer"}} onClick={switchLanguage} aria-label={t("Chuyển sang tiếng Anh","Switch to Vietnamese")}>{english?"VIE":"ENG"}</button>
            <Link href="/account" aria-label={t("Tài khoản","Account")} title={t("Tài khoản","Account")} className="site-account" onClick={closeMenu} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,minHeight:44}}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></svg>
            </Link>
            {websiteSettings.cartEnabled ? (
              <Link className="site-bag" aria-label={t("Giỏ hàng","Shopping bag")} href="/cart" onClick={closeMenu}>
                {isMobile ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-label={t("Giỏ hàng","Shopping bag")}><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg> : t("GIỎ HÀNG","BAG")}
                {cartCount > 0 ? <span>{cartCount}</span> : null}
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {isMobile && mobileOpen ? navigationContent : null}

      <button
        className={`site-mega-overlay${(isMobile ? mobileOpen : openId) ? " is-visible" : ""}`}
        style={{ "--mega-overlay-opacity": String(navigation.settings.megaOverlayOpacity) } as CSSProperties}
        type="button"
        tabIndex={(isMobile ? mobileOpen : openId) ? 0 : -1}
        aria-label="Đóng menu"
        onClick={closeMenu}
      />
    </>
  );
}
