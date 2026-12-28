import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { customerCoreFetch, customerCookieNames, safeOrigin, relay } from "@/lib/customer-bff";

// Same upstream configuration as /api/storefront/settings. Never expose credentials.
const CORE_API = (process.env.CORE_API_URL || process.env.NEXT_PUBLIC_CORE_API_URL ||
  "https://the1970-core-api-production.up.railway.app").replace(/\/$/, "");
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
const NO_STORE = { "Cache-Control": "no-store" };
const positiveId = (value: string | null) => !!value && /^[1-9]\d{0,9}$/.test(value);
function fail(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE });
}

async function forward(path: string, method: "GET" | "POST", body?: string) {
  const controller = new AbortController();
  // The GHN backend may perform several sequential reads. Do not automatically retry orders.
  const timer = setTimeout(() => controller.abort(), 55000);
  try {
    const upstream = await fetch(`${CORE_API}/storefront/commerce/${path}`, {
      method, cache: "no-store", redirect: "error", signal: controller.signal,
      headers: { Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
      ...(body !== undefined ? { body } : {}),
    });
    const raw = await upstream.text();
    let data: unknown;
    try { data = JSON.parse(raw); } catch { return fail("Máy chủ giỏ hàng trả dữ liệu không hợp lệ.", 502); }
    if (!upstream.ok && upstream.status >= 500) {
      return fail(method === "POST" ? "Máy chủ chưa xác nhận kết quả đặt hàng. Liên hệ shop trước khi đặt lại." : "Máy chủ địa chỉ đang gián đoạn. Vui lòng thử lại.", upstream.status);
    }
    return NextResponse.json(data, { status: upstream.status, headers: NO_STORE });
  } catch {
    return fail(method === "POST" ? "Chưa xác nhận được kết quả đặt hàng. Vui lòng liên hệ shop trước khi đặt lại." : "Không kết nối được máy chủ địa chỉ. Vui lòng thử lại.", 502);
  } finally { clearTimeout(timer); }
}

export async function GET(request: NextRequest, { params }: Context) {
  const path = (await params).path.join("/");
  const query = request.nextUrl.searchParams;
  if (path === "addresses/provinces") return forward(path, "GET");
  const provinceId = query.get("provinceId");
  if (path === "addresses/districts") {
    if (!positiveId(provinceId)) return fail("provinceId không hợp lệ.", 400);
    return forward(`${path}?provinceId=${encodeURIComponent(provinceId!)}`, "GET");
  }
  if (path === "addresses/wards") {
    const districtId = query.get("districtId");
    if (!positiveId(provinceId) || !positiveId(districtId)) return fail("Mã tỉnh hoặc huyện không hợp lệ.", 400);
    return forward(`${path}?provinceId=${encodeURIComponent(provinceId!)}&districtId=${encodeURIComponent(districtId!)}`, "GET");
  }
  return fail("Không tìm thấy API.", 404);
}

export async function POST(request: NextRequest, { params }: Context) {
  if (!safeOrigin(request)) return fail("Yêu cầu không hợp lệ.",403);
  const path = (await params).path.join("/");
  if (path !== "orders" && path !== "payos/status" && path !== "quote/us" && path !== "paypal-sandbox/start" && path !== "paypal-sandbox/capture") return fail("Không tìm thấy API.", 404);
  if (["https://the1970.co","https://www.the1970.co"].includes(request.nextUrl.origin) && ["orders","payos/status"].includes(path)) return fail("Use US checkout.",403);
  const sandboxSite=process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_ENABLED==="true" && request.nextUrl.origin===process.env.NEXT_PUBLIC_PAYPAL_SANDBOX_STOREFRONT_URL;
  if(sandboxSite && (path==="orders" || path==="payos/status"))return fail("Sandbox: real checkout disabled.",403);
  const raw = await request.text();
  if (raw.length > 128 * 1024) return fail("Dữ liệu đơn hàng quá lớn.", 413);
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail("Dữ liệu đơn hàng không hợp lệ.", 400);
  } catch { return fail("Dữ liệu đơn hàng không hợp lệ.", 400); }
  if (path === "quote/us") return forward(path,"POST",raw);
  if (path === "paypal-sandbox/start" || path === "paypal-sandbox/capture") {
    if (!sandboxSite) return fail("Not found.",404);
    if (raw.length > 32768) return fail("Invalid sandbox request.",413);
    return forward(path,"POST",raw);
  }
  if (path === "payos/status") {
    // Receipt token authorizes only its own payment; never forward customer cookies here.
    if (raw.length > 1024) return fail("Dữ liệu không hợp lệ.",400);
    try {
      const r=await fetch(`${CORE_API}/storefront/commerce/payos/status`,{method:"POST",headers:{"Content-Type":"application/json"},body:raw,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
      return relay(r);
    } catch { return fail("Chưa kiểm tra được thanh toán. Vui lòng thử lại.",502); }
  }
  const jar=await cookies();
  if(jar.get(customerCookieNames.ACCESS)||jar.get(customerCookieNames.REFRESH)) {
    // Do not silently create a guest order if the signed-in session is invalid.
    const me=await customerCoreFetch("/storefront/auth/me");
    if(!me.ok)return fail(me.status===401?"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại hoặc đặt hàng với tư cách khách.":"Chưa kiểm tra được tài khoản. Vui lòng thử lại.",me.status);
    const r=await customerCoreFetch("/storefront/commerce/orders/account",{method:"POST",body:raw,signal:AbortSignal.timeout(55000)});
    if(r.status>=500)return fail("Chưa xác nhận được kết quả đặt hàng. Liên hệ shop trước khi đặt lại.",r.status);
    return relay(r);
  }
  return forward("orders", "POST", raw);
}
