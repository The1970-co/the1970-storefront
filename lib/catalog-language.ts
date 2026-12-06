// Shared display labels only: never change variant values, IDs or navigation URLs.
const labels: Record<string, string> = {
  'đen':'Black','trắng':'White','kem':'Cream','be':'Beige','nâu':'Brown',
  'nâu vàng':'Golden Brown','nâu đậm':'Dark Brown','nâu nhạt':'Light Brown','nâu camel':'Camel Brown',
  'than':'Navy','than be':'Navy / Beige','xanh than':'Navy','xanh than nhạt':'Light Navy',
  'xanh navy':'Navy','xanh rêu':'Olive','rêu':'Olive','xanh lá':'Green','xanh dương':'Blue',
  'xanh da trời':'Sky Blue','xanh nhạt':'Light Blue','xanh đậm':'Dark Blue','xanh':'Blue',
  'xám':'Gray','ghi':'Gray','ghi đậm':'Dark Gray','ghi nhạt':'Light Gray',
  'đỏ':'Red','đỏ đô':'Burgundy','vàng':'Yellow','vàng cam':'Golden Orange','cam':'Orange','hồng':'Pink','tím':'Purple',
  'áo khoác dạ':'Wool Coats','áo khoác da':'Leather Jackets','áo khoác da lộn':'Suede Jackets',
  'áo khoác giả da lộn':'Faux Suede Jackets','áo khoác gió':'Windbreakers',
  'áo khoác denim':'Denim Jackets','áo phao':'Puffer Jackets','áo khoác phao':'Puffer Jackets',
  'áo khoác':'Jackets','áo sơ mi':'Shirts','sơ mi':'Shirts','áo sơ mi kẻ':'Checked Shirts',
  'sơ mi kẻ':'Checked Shirts','áo sơ mi kẻ sọc':'Striped Shirts','sơ mi oxford':'Oxford Shirts',
  'áo sơ mi oxford':'Oxford Shirts','áo sơ mi trơn':'Solid Shirts','sơ mi trơn':'Solid Shirts',
  'áo sơ mi dài tay':'Long-Sleeve Shirts','áo sơ mi cộc tay':'Short-Sleeve Shirts',
  'áo phông':'T-Shirts','áo thun':'T-Shirts','áo polo':'Polo Shirts','áo len':'Knitwear',
  'áo giữ nhiệt':'Thermal Tops','áo blazer':'Blazers','áo blazer, suit':'Blazers & Suits',
  'quần':'Bottoms','quần jean':'Jeans','quần jeans':'Jeans','quần kaki':'Chinos',
  'quần kaki dài':'Chinos','quần âu':'Dress Pants','quần short':'Shorts','quần đùi':'Shorts',
  'giày':'Shoes','giày da':'Leather Shoes','giày lười':'Loafers','giày thể thao':'Sneakers',
  'phụ kiện':'Accessories','thắt lưng':'Belts','ví':'Wallets','ví da':'Leather Wallets',
  'mũ':'Hats','tất':'Socks','khăn':'Scarves','balo':'Backpacks','ba lô':'Backpacks',
  'túi xách':'Bags','balo, túi xách':'Bags & Backpacks','tất cả sản phẩm':'All Products',
  'hàng mới về':'New Arrivals','bán chạy':'Best Sellers',
};
export function catalogEnglish(value: string): string {
  const key=value.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
  if(labels[key]) return labels[key];
  if(key.startsWith('tất cả ')) {
    const rest=key.slice(7);
    if(labels[rest]) return `All ${labels[rest]}`;
  }
  // Translate compound color labels without altering already-English names.
  if(/[\/,+]/.test(value)) return value.split(/([\/,+])/).map(part=>labels[part.trim().toLowerCase()] || part.trim()).join(' ').replace(/\s+/g,' ').trim();
  return value;
}
