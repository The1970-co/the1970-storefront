const labels = new Map([
  ["giày","Shoes"], ["áo khoác","Jackets"], ["balo, túi xách","Bags & Backpacks"],
  ["sơ mi","Shirts"], ["áo sơ mi","Shirts"], ["áo phông","T-shirts"], ["áo thun","T-shirts"],
  ["quần","Bottoms"], ["áo len","Knitwear"], ["phụ kiện","Accessories"],
  ["áo blazer, suit","Blazers & Suits"], ["hàng mới","New Arrivals"], ["hàng mới về","New Arrivals"],
  ["mới nhất","Latest"], ["bán chạy","Best Sellers"], ["sản phẩm nổi bật","Featured Products"],
  ["bộ sưu tập","Collections"], ["bộ sưu tập theo mùa","Seasonal Collection"], ["tất cả sản phẩm","All Products"],
  ["góc nhìn thương hiệu","Our Point of View"], ["xem tất cả","View all"], ["xem sản phẩm","Shop now"],
  ["xem thêm","Explore"], ["đen","Black"], ["trắng","White"], ["nâu","Brown"], ["xám","Gray"],
]);

export function homepageEnglish(vi: string, en?: unknown) {
  const english = typeof en === "string" ? en.trim() : "";
  return english || labels.get(vi.normalize("NFC").trim().replace(/\s+/g," ").toLowerCase()) || vi;
}
