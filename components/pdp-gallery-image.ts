export function optimizedImage(url: string, width: number) {
  try {
    const u = new URL(url);
    if (u.hostname !== "res.cloudinary.com" || u.protocol !== "https:" || !/\/image\/upload\/v\d+\//.test(u.pathname) || u.searchParams.has("__cld_token__") || u.searchParams.has("signature")) return url;
    u.pathname = u.pathname.replace(/\/image\/upload\/(v\d+\/)/, `/image/upload/c_limit,w_${width},f_auto,q_auto:eco/$1`);
    return u.toString();
  } catch { return url; }
}
export function imageSrcSet(url: string, widths: number[]) {
  return optimizedImage(url,widths[0])===url ? undefined : widths.map(width=>`${optimizedImage(url,width)} ${width}w`).join(", ");
}
