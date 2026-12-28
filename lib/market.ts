import type { MarketCode } from '@/types/storefront';
export type Market = {code:MarketCode; locale:'vi-VN'|'en-US'; currency:'VND'|'USD'; domain:string};
export function marketFromHost(host=''): Market {
  const clean=host.split(':')[0].trim().toLowerCase().replace(/\.$/, '');
  const vn=(process.env.VN_DOMAIN||'the1970.vn').trim().toLowerCase();
  const intl=(process.env.INTL_DOMAIN||'the1970.co').trim().toLowerCase();
  // Explicit VN storefronts must take priority over the international suffix.
  if (clean === 'test.the1970.co' || clean === 'web.the1970.co' || clean === 'the1970.vn' ||
      clean.endsWith('.the1970.vn') || clean === vn || clean.endsWith('.'+vn) ||
      clean === 'localhost' || clean === '127.0.0.1') {
    return {code:'VN',locale:'vi-VN',currency:'VND',domain:vn};
  }
  if(clean===intl || clean==='www.'+intl) return {code:'INTL',locale:'en-US',currency:'USD',domain:intl};
  return {code:'VN',locale:'vi-VN',currency:'VND',domain:vn};
}
export function t(code:MarketCode){return code==='VN'?{
  new:'HÀNG MỚI',shop:'SẢN PHẨM',jackets:'ÁO KHOÁC',shirts:'SƠ MI',pants:'QUẦN',sale:'SALE',bag:'GIỎ HÀNG',add:'THÊM VÀO GIỎ',view:'XEM SẢN PHẨM',hero:'NEW SEASON',sub:'Vintage menswear, refined for everyday wear.'
}:{new:'NEW ARRIVALS',shop:'SHOP',jackets:'JACKETS',shirts:'SHIRTS',pants:'TROUSERS',sale:'SALE',bag:'BAG',add:'ADD TO BAG',view:'VIEW PRODUCT',hero:'NEW SEASON',sub:'Vintage menswear, refined for everyday wear.'}}
