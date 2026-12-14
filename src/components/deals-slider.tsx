import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/data/site";
import { ProductImage } from "./product-image";
import { ProductPricing } from "./deal-pricing";
import { getDealPricing } from "@/data/deals";
import { applyProductVariant } from "@/data/product-variants";

export function DealsSlider({ products }: { products: Product[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex((index) => (products.length ? index % products.length : 0));
  }, [products.length]);

  useEffect(() => {
    if (paused || products.length < 2) return;
    const timer = window.setInterval(
      () => setActiveIndex((index) => (index + 1) % products.length),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [paused, products.length]);

  if (!products.length) return null;

  const currentProduct = products[activeIndex] ?? products[0];
  if (!currentProduct) return null;
  const dealVariant = currentProduct.hasVariants
    ? currentProduct.variants?.find(
        (variant) =>
          variant.stock > 0 &&
          variant.dealPrice !== undefined &&
          getDealPricing({ isDeal: true, price: variant.price, dealPrice: variant.dealPrice }) !==
            null,
      )
    : undefined;
  const activeProduct = applyProductVariant(currentProduct, dealVariant);

  const move = (offset: number) => {
    setActiveIndex((index) => (index + offset + products.length) % products.length);
  };

  return (
    <section
      aria-label="Current deals"
      className="mx-auto mt-8 max-w-7xl px-5 lg:px-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50 via-white to-rose-50 p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-rose-700 uppercase">
              Limited-time offers
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
              Deals
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous deal"
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-emerald-700 hover:text-emerald-800"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next deal"
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-emerald-700 hover:text-emerald-800"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div
          key={activeProduct.id}
          className="grid items-center gap-5 animate-in fade-in duration-300 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-8"
        >
          <Link
            to="/products/$productId"
            params={{ productId: activeProduct.id }}
            aria-label={`View ${activeProduct.name} deal`}
            className="grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl border border-white bg-white/80 p-5"
          >
            <ProductImage product={activeProduct} />
          </Link>
          <div>
            <Link
              to="/products/$productId"
              params={{ productId: activeProduct.id }}
              className="font-display text-xl leading-snug font-semibold text-slate-900 hover:text-emerald-800 sm:text-2xl"
            >
              {activeProduct.name}
            </Link>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {activeProduct.summary}
            </p>
            <div className="mt-4">
              <ProductPricing product={activeProduct} />
            </div>
            <p className="mt-3 text-xs font-semibold text-emerald-800">In stock · Limited offer</p>
          </div>
        </div>
        {products.length > 1 ? (
          <div className="mt-5 flex justify-center gap-2" aria-label="Choose a deal">
            {products.map((product, index) => (
              <button
                key={product.id}
                type="button"
                aria-label={`Show deal ${index + 1}: ${product.name}`}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  index === activeIndex ? "w-6 bg-emerald-800" : "w-2 bg-slate-300"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
