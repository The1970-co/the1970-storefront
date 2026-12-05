const catalogTerms: Array<[string,string]> = [
  ["áo khoác giả da lộn","Faux Suede Jacket"],["áo khoác da lộn","Suede Jacket"],["khoác da lộn","Suede Jacket"],
  ["áo khoác denim","Denim Jacket"],["áo khoác gió","Windbreaker"],["áo khoác","Jacket"],
  ["áo sơ mi oxford","Oxford Shirt"],["sơ mi oxford","Oxford Shirt"],["áo sơ mi","Shirt"],["sơ mi","Shirt"],
  ["áo thun","T-Shirt"],["áo phông","T-Shirt"],["áo len","Sweater"],["quần jeans","Jeans"],["quần jean","Jeans"],
  ["quần kaki","Chinos"],["quần âu","Dress Pants"],["quần short","Shorts"],["giày","Shoes"],["túi xách","Bag"],["balo","Backpack"],
  ["kẻ sọc","Striped"],["kẻ caro","Checked"],["dài",""],["đen","Black"],["trắng","White"],["nâu đậm","Dark Brown"],["nâu","Brown"],["xanh than","Navy"],["xám","Gray"],
];

export function productNameForLanguage(product:{name:string;titleVi?:unknown;titleEn?:unknown},language:"vi"|"en") {
  const titleVi=typeof product.titleVi==="string" && product.titleVi.trim() ? product.titleVi.trim() : product.name;
  if(language==="vi")return titleVi;
  if(typeof product.titleEn==="string" && product.titleEn.trim())return product.titleEn.trim();
  return catalogTerms.reduce((name,[vi,en])=>name.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${vi}(?=$|[^\\p{L}\\p{N}])`,"giu"),(_,prefix:string)=>prefix+en),titleVi).replace(/\s{2,}/g," ").trim();
}
