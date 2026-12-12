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

export function getProductFilterCategoryIdFromId(value: string) {
  const categoryId = value.toLowerCase().replace(/[_\s]+/g, "-");
  if (categoryId.includes("solar-panel")) return "solar-panels";
  if (categoryId.includes("inverter") || /on-grid|off-grid/.test(categoryId)) return "inverters";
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

export function getProductFilterCategoryId(product: Product) {
  return getProductFilterCategoryIdFromId(product.categoryId);
}

export function isAvailablePricedProduct(product: Product) {
  const availability = product.availability?.toLowerCase().replace(/[\s_]+/g, "-");
  const status = product.status?.toLowerCase().replace(/[\s_]+/g, "-");
  const hasStock =
    product.stock === undefined || (Number.isFinite(product.stock) && product.stock > 0);
  return (
    hasStock &&
    product.inStock !== false &&
    status !== "unavailable" &&
    status !== "out-of-stock" &&
    availability !== "unavailable" &&
    availability !== "out-of-stock" &&
    product.price !== undefined &&
    Number.isFinite(product.price) &&
    product.price >= 0 &&
    product.showPrice !== false &&
    !product.contactForPrice
  );
}

export function isActiveDealProduct(product: Product) {
  return (
    getDealPricing(product) !== null &&
    typeof product.stock === "number" &&
    Number.isFinite(product.stock) &&
    product.stock > 0 &&
    product.status !== "draft" &&
    isAvailablePricedProduct(product)
  );
}

export function getProductCategoryPriority(product: Product) {
  const categoryId = getProductFilterCategoryId(product);
  if (categoryId === "solar-panels") return 0;
  if (categoryId === "inverters") return 1;
  if (categoryId === "lithium-batteries") return 2;
  if (categoryId === "mounting-structures") return 3;
  if (categoryId === "breakers") return 4;
  return categoryId === "accessories" ? 6 : 5;
}

export function getProductsForFilterCategory(categoryId: string, productList: Product[]) {
  return categoryId === "all"
    ? productList
    : productList.filter((product) => getProductFilterCategoryId(product) === categoryId);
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
): HeaderProductCategory[] {
  const categories = shoppingCategories.map((category) => ({
    id: category.id,
    label: category.label,
    href: category.href,
  }));

  return categories.flatMap((category) => {
    const categoryProducts = productList
      .filter(isAvailablePricedProduct)
      .filter((product) => getProductFilterCategoryId(product) === category.id);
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
        id: category.id,
        label: category.label,
        href: category.href,
        companies: [...groupedProducts.values()].sort((a, b) => a.name.localeCompare(b.name)),
      },
    ];
  });
}
