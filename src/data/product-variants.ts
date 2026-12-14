import type { Product } from "@/data/site";

export type ProductOptionGroup = {
  name: string;
  type: "button" | "color";
  values: string[];
};

export type ProductVariant = {
  id: string;
  options: Record<string, string>;
  label?: string;
  sku?: string;
  model?: string;
  description?: string;
  specifications?: string[];
  price: number;
  dealPrice?: number;
  stock: number;
  colorHex?: string;
};

export function getDefaultVariant(variants: ProductVariant[] = []) {
  return variants.find((variant) => Number(variant.stock) > 0) ?? variants[0];
}

export function applyProductVariant(product: Product, variant?: ProductVariant): Product {
  if (!variant) return product;

  const { dealPrice: _dealPrice, ...productWithoutDealPrice } = product;
  const hasDeal =
    typeof variant.dealPrice === "number" &&
    Number.isFinite(variant.dealPrice) &&
    variant.dealPrice > 0 &&
    variant.dealPrice < variant.price;
  const variantIdentifier = variant.sku || variant.model;
  const specs = variant.specifications?.length ? variant.specifications : product.specs;

  return {
    ...productWithoutDealPrice,
    specs: specs.map((spec) =>
      variantIdentifier && /^\s*(model|sku)\s*[:#-]/i.test(spec)
        ? `${spec.match(/^\s*(model|sku)/i)?.[1]}: ${variantIdentifier}`
        : spec,
    ),
    price: variant.price,
    ...(hasDeal ? { dealPrice: variant.dealPrice } : {}),
    isDeal: hasDeal,
    ...(variant.sku || product.sku ? { sku: variant.sku || product.sku } : {}),
    ...(variant.model || variant.sku || product.model
      ? { model: variant.model || variant.sku || product.model }
      : {}),
    stock: Number(variant.stock) || 0,
    inStock: Number(variant.stock) > 0,
    selectedVariant: variant,
  };
}
