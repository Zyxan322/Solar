import { brands, productCategories, type Product } from "@/data/site";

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
    id: "breakers",
    label: "Breakers",
    href: "/breakers",
    description:
      "Explore circuit protection, switching and electrical accessories for solar installations.",
    productCategoryIds: ["ac-protection", "dc-protection", "accessories"],
    brands: ["CHINT", "MORA"],
  },
] as const;

export type ShoppingCategoryId = (typeof shoppingCategories)[number]["id"];

export function getShoppingCategoryProducts(
  categoryId: ShoppingCategoryId,
  productList: Product[],
) {
  const category = shoppingCategories.find((entry) => entry.id === categoryId);
  if (!category) return [];

  return productList.filter((product) =>
    category.productCategoryIds.some((id) => id === product.categoryId),
  );
}

export type HeaderProductCategory = {
  id: string;
  label: string;
  companies: {
    id: string;
    name: string;
    products: Product[];
  }[];
};

export function getHeaderProductCategories(
  productList: Product[],
  catalogCategories?: { id: string; label: string }[],
  catalogBrands?: { id: string; name: string }[],
): HeaderProductCategory[] {
  const categoriesToShow = catalogCategories ?? productCategories;
  const categories = [
    ...shoppingCategories.map((category) => ({
      id: category.id,
      label: category.label,
      productCategoryIds: category.productCategoryIds as readonly string[],
    })),
    ...categoriesToShow
      .filter(
        (category) =>
          !shoppingCategories.some((shoppingCategory) =>
            shoppingCategory.productCategoryIds.some((id) => id === category.id),
          ),
      )
      .map((category) => ({
        id: category.id,
        label: category.label,
        productCategoryIds: [category.id],
      })),
  ];

  return categories.map((category) => {
    const categoryProducts = productList.filter((product) =>
      category.productCategoryIds.some((id) => id === product.categoryId),
    );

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

    return {
      id: category.id,
      label: category.label,
      companies: [...groupedProducts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    };
  });
}
