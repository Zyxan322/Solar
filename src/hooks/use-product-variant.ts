import { useEffect, useState } from "react";
import type { Product } from "@/data/site";
import {
  applyProductVariant,
  getDefaultVariant,
  type ProductVariant,
} from "@/data/product-variants";

export function useProductVariant(product: Product) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    product.selectedVariant?.id,
  );
  const variants = product.hasVariants ? (product.variants ?? []) : [];
  const defaultVariant = getDefaultVariant(variants);
  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ?? defaultVariant;

  useEffect(() => {
    setSelectedVariantId(product.selectedVariant?.id ?? defaultVariant?.id);
  }, [product.id, product.selectedVariant?.id, defaultVariant?.id]);

  return {
    selectedVariant,
    selectedProduct: applyProductVariant(product, selectedVariant),
    selectVariant: (variant: ProductVariant) => setSelectedVariantId(variant.id),
  };
}
