import { getDealPricing } from "@/data/deals";
import type { Product } from "@/data/site";
import { formatPrice } from "./cart-context";

export function ProductPricing({
  product,
  prominent = false,
}: {
  product: Product;
  prominent?: boolean;
}) {
  if (product.showPrice === false || product.contactForPrice || product.price === undefined) {
    return (
      <p
        className={
          prominent ? "text-xl font-semibold text-slate-900" : "text-sm font-semibold text-primary"
        }
      >
        Price on request
      </p>
    );
  }

  const deal = getDealPricing(product);
  if (deal) {
    return (
      <div className="space-y-1.5" aria-label={`${deal.discountPercentage}% discount`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-rose-800 uppercase">
            {deal.badge}
          </span>
          <span className="text-xs font-bold text-rose-700">{deal.discountPercentage}% OFF</span>
        </div>
        <p className="text-xl leading-tight font-extrabold tracking-tight text-emerald-800 sm:text-2xl">
          {formatPrice(deal.dealPrice)}
          {product.priceUnit ? (
            <span className="ml-1 text-xs font-semibold text-slate-500">/ {product.priceUnit}</span>
          ) : null}
        </p>
        <p className="text-xs font-medium text-slate-600">
          Was <del className="font-semibold text-slate-500">{formatPrice(deal.regularPrice)}</del>
        </p>
      </div>
    );
  }

  return (
    <p
      className={
        prominent ? "text-xl font-semibold text-slate-900" : "text-sm font-semibold text-primary"
      }
    >
      {formatPrice(product.price)}
      {product.priceUnit ? ` / ${product.priceUnit}` : ""}
    </p>
  );
}
