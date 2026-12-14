import { brands, type Product } from "@/data/site";
import { getDealPricing } from "@/data/deals";

export const shoppingCategories = [
  {
    id: "solar-panels",
    label: "Solar Panels",
    href: "/solar-panels",
    description:
      "Explore dependable solar modules selected for high output, long-term performance and Pakistan's climate.",
    productCategoryIds: ["solar-panels"],
    brands: ["JinkoSolar", "LONGi Solar", "Trina Solar", "JA Solar", "Canadian Solar"],
  },
  {
    id: "inverters",
    label: "Inverters",
    href: "/inverters",
    description:
      "Find reliable conversion and hybrid inverter solutions for homes and commercial solar systems.",
    productCategoryIds: ["hybrid-inverters", "solar-inverters"],
    brands: [
      "Huawei",
      "Sungrow",
      "Growatt",
      "SMA Solar Technology",
      "GoodWe",
      "Fronius",
      "SolarEdge",
      "Inverex",
      "Enphase Energy",
      "Victron Energy",
    ],
  },
  {
    id: "lithium-batteries",
    label: "Lithium Batteries",
    href: "/categories/lithium-batteries",
    description: "Explore lithium battery storage for dependable solar energy backup.",
    productCategoryIds: ["lithium-batteries", "energy-storage"],
    brands: [],
  },
  {
    id: "mounting-structures",
    label: "Mounting Structures",
    href: "/categories/mounting-structures",
    description: "Browse durable solar panel mounting and roof structure solutions.",
    productCategoryIds: ["mounting-structures"],
    brands: [],
  },
  {
    id: "breakers",
    label: "Breakers",
    href: "/breakers",
    description:
      "Explore circuit protection, switching and electrical accessories for solar installations.",
    productCategoryIds: ["ac-protection", "dc-protection", "circuit-breakers", "spd"],
    brands: ["CHINT", "MORA"],
  },
  {
    id: "accessories",
    label: "Accessories",
    href: "/categories/accessories",
    description: "Browse in-stock accessories for solar and electrical installations.",
    productCategoryIds: ["accessories"],
    brands: [],
  },
] as const;

export type ShoppingCategoryId = (typeof shoppingCategories)[number]["id"];

export const productFilterCategories = shoppingCategories.map(({ id, label }) => ({ id, label }));

export type CatalogProductCategory = {
  id: string;
  label: string;
  slug?: string;
  status?: string;
};

function normalizeCategoryValue(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-");
}

function categoryValues(category: CatalogProductCategory) {
  return [category.id, category.slug, category.label]
    .filter((value): value is string => Boolean(value?.trim()))
    .map(normalizeCategoryValue);
}

function matchesCategory(product: Product, category: CatalogProductCategory) {
  const productCategory = normalizeCategoryValue(product.categoryId);
  if (categoryValues(category).includes(productCategory)) return true;
  const productAlias = getProductFilterCategoryIdFromId(product.categoryId);
  const categoryAlias = getProductFilterCategoryIdFromId(category.id);
  return productAlias !== undefined && productAlias === categoryAlias;
}

function getCategoryRouteId(category: CatalogProductCategory) {
  return category.slug?.trim() || category.id.trim();
}

export function getProductFilterCategoryIdFromId(
  value: string,
  categories: CatalogProductCategory[] = productFilterCategories,
) {
  const categoryId = normalizeCategoryValue(value);
  const matchedCategory = categories.find((category) =>
    categoryValues(category).includes(categoryId),
  );
  if (matchedCategory) return getCategoryRouteId(matchedCategory);

  if (categoryId.includes("solar-panel")) return "solar-panels";
  if (categoryId.includes("inverter") || /on-grid|off-grid/.test(categoryId)) return "inverters";
  if (categoryId.includes("vfd") || categoryId.includes("variable-frequency")) return "vfds";
  if (
    categoryId.includes("lithium") ||
    categoryId.includes("battery") ||
    categoryId === "energy-storage"
  ) {
    return "lithium-batteries";
  }
  if (categoryId.includes("mounting") || categoryId.includes("structure")) {
    return "mounting-structures";
  }
  if (
    categoryId.includes("breaker") ||
    categoryId.includes("protection") ||
    categoryId.includes("circuit-breaker") ||
    categoryId.includes("spd")
  ) {
    return "breakers";
  }
  if (categoryId === "accessories" || categoryId === "accessory") return "accessories";
  return undefined;
}

export function getProductFilterCategoryId(
  product: Product,
  categories: CatalogProductCategory[] = productFilterCategories,
) {
  const matchedCategory = categories.find((category) => matchesCategory(product, category));
  return matchedCategory
    ? getCategoryRouteId(matchedCategory)
    : getProductFilterCategoryIdFromId(product.categoryId, categories);
}

export function isAvailablePricedProduct(product: Product) {
  const availability = product.availability?.toLowerCase().replace(/[\s_]+/g, "-");
  const status = product.status?.toLowerCase().replace(/[\s_]+/g, "-");
  const hasStock =
    typeof product.stock === "number" && Number.isFinite(product.stock) && product.stock > 0;
  return (
    hasStock &&
    product.inStock !== false &&
    status !== "unavailable" &&
    status !== "out-of-stock" &&
    availability !== "unavailable" &&
    availability !== "out-of-stock" &&
    product.price !== undefined &&
    Number.isFinite(product.price) &&
    product.price > 0 &&
    product.showPrice !== false &&
    !product.contactForPrice
  );
}

export function isActiveDealProduct(product: Product) {
  const hasVariantDeal =
    product.hasVariants === true &&
    (product.variants ?? []).some(
      (variant) =>
        variant.stock > 0 &&
        variant.dealPrice !== undefined &&
        getDealPricing({ isDeal: true, price: variant.price, dealPrice: variant.dealPrice }) !==
          null,
    );
  return (
    (getDealPricing(product) !== null || hasVariantDeal) &&
    typeof product.stock === "number" &&
    Number.isFinite(product.stock) &&
    product.stock > 0 &&
    product.status !== "draft" &&
    isAvailablePricedProduct(product)
  );
}

export function getProductCategoryPriority(
  product: Product,
  categories: CatalogProductCategory[] = productFilterCategories,
) {
  const matchedCategory = categories.find((category) => matchesCategory(product, category));
  if (matchedCategory) return getCategoryPriority(matchedCategory);
  const categoryId = getProductFilterCategoryId(product);
  if (categoryId === "solar-panels") return 0;
  if (categoryId === "inverters") return 1;
  if (categoryId === "vfds") return 2;
  if (categoryId === "lithium-batteries") return 3;
  if (categoryId === "mounting-structures") return 4;
  if (categoryId === "breakers") return 5;
  return categoryId === "accessories" ? 7 : 6;
}

export function getProductsForFilterCategory(
  categoryId: string,
  productList: Product[],
  categories: CatalogProductCategory[] = productFilterCategories,
) {
  if (categoryId === "all") return productList;
  const category = categories.find((entry) =>
    categoryValues(entry).includes(normalizeCategoryValue(categoryId)),
  );
  return category
    ? productList.filter((product) => matchesCategory(product, category))
    : productList.filter(
        (product) =>
          getProductFilterCategoryIdFromId(product.categoryId, categories) ===
          getProductFilterCategoryIdFromId(categoryId, categories),
      );
}

export function getShoppingCategoryProducts(
  categoryId: ShoppingCategoryId,
  productList: Product[],
) {
  return productList.filter((product) => getProductFilterCategoryId(product) === categoryId);
}

export type HeaderProductCategory = {
  id: string;
  label: string;
  href: string;
  companies: {
    id: string;
    name: string;
    products: Product[];
  }[];
};

export function getHeaderProductCategories(
  productList: Product[],
  catalogBrands?: { id: string; name: string }[],
  catalogCategories?: CatalogProductCategory[],
): HeaderProductCategory[] {
  const categories = getVisibleProductCategories(productList, catalogCategories);

  return categories.flatMap((category) => {
    const categoryProducts = productList
      .filter(isAvailablePricedProduct)
      .filter((product) => matchesCategory(product, category));
    if (!categoryProducts.length) return [];

    const groupedProducts = new Map<string, HeaderProductCategory["companies"][number]>();
    for (const product of categoryProducts) {
      const companyId = product.brandId?.trim() || "unspecified";
      let company = groupedProducts.get(companyId);
      if (!company) {
        company = {
          id: companyId,
          name:
            companyId === "unspecified"
              ? "Other products"
              : (catalogBrands?.find((brand) => brand.id === companyId)?.name ??
                brands.find((brand) => brand.id === companyId)?.name ??
                companyId),
          products: [],
        };
        groupedProducts.set(companyId, company);
      }
      company.products.push(product);
    }

    return [
      {
        id: getCategoryRouteId(category),
        label: category.label,
        href: `/categories/${getCategoryRouteId(category)}`,
        companies: [...groupedProducts.values()].sort((a, b) => a.name.localeCompare(b.name)),
      },
    ];
  });
}

export function getVisibleProductCategories(
  productList: Product[],
  catalogCategories?: CatalogProductCategory[],
) {
  const categories =
    catalogCategories ??
    productFilterCategories.map((category) => ({ ...category, status: "active" }));
  return categories
    .filter((category) => category.status === "active" || category.status === "published")
    .filter((category) =>
      productList.some(
        (product) => isAvailablePricedProduct(product) && matchesCategory(product, category),
      ),
    )
    .sort(
      (a, b) => getCategoryPriority(a) - getCategoryPriority(b) || a.label.localeCompare(b.label),
    );
}

export function getCategoryPriority(category: CatalogProductCategory) {
  const value = normalizeCategoryValue(`${category.id} ${category.slug ?? ""} ${category.label}`);
  if (value.includes("solar-panel")) return 0;
  if (value.includes("inverter")) return 1;
  if (value.includes("vfd") || value.includes("variable-frequency")) return 2;
  if (value.includes("lithium") || value.includes("battery") || value.includes("energy-storage")) {
    return 3;
  }
  if (value.includes("mounting") || value.includes("structure")) return 4;
  if (
    value.includes("breaker") ||
    value.includes("protection") ||
    value.includes("circuit-breaker") ||
    value.includes("spd")
  ) {
    return 5;
  }
  if (value.includes("accessor")) return 7;
  return 6;
}
