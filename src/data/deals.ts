export type DealProduct = {
  isDeal?: boolean;
  dealPrice?: number;
  dealBadge?: string;
  price?: number;
};

export function getDealPricing(product: DealProduct) {
  if (
    product.isDeal !== true ||
    !Number.isFinite(product.price) ||
    !Number.isFinite(product.dealPrice) ||
    product.price === undefined ||
    product.dealPrice === undefined ||
    product.dealPrice <= 0 ||
    product.dealPrice >= product.price
  ) {
    return null;
  }

  const savings = product.price - product.dealPrice;
  return {
    regularPrice: product.price,
    dealPrice: product.dealPrice,
    savings,
    discountPercentage: Number(((savings / product.price) * 100).toFixed(2)),
    badge: product.dealBadge?.trim() || "DEAL",
  };
}

export function getProductDisplayPrice(product: DealProduct) {
  return getDealPricing(product)?.dealPrice ?? product.price;
}
