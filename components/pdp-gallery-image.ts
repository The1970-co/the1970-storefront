export function optimizedImage(url: string, width: number) {
  try {
    const u = new URL(url);
    if (u.hostname !== "res.cloudinary.com" || u.protocol !== "https:" || !/\/image\/upload\/v\d+\//.test(u.pathname) || u.searchParams.has("__cld_token__") || u.searchParams.has("signature")) return url;
    u.pathname = u.pathname.replace(/\/image\/upload\/(v\d+\/)/, `/image/upload/c_limit,w_${width},f_auto,q_auto:${width >= 640 ? "good" : "eco"}/$1`);
    return u.toString();
  } catch { return url; }
}
export function imageSrcSet(url: string, widths: number[]) {
  const candidates=widths.some(w=>w>=900)?[...new Set([...widths,1440,1920,2400])].sort((a,b)=>a-b):widths;
  return optimizedImage(url,widths[0])===url ? undefined : candidates.map(width=>`${optimizedImage(url,width)} ${width}w`).join(", ");
}
