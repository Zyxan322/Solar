import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { products, type Product, withProductDefaults } from "@/data/site";
import { useCart } from "./cart-context";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { MagneticButton } from "./ui/magnetic-button";
import { SectionHeading } from "./ui/section-heading";
import { Reveal } from "./ui/reveal";
import { ProductCard } from "./product-card";
import { ProductPricing } from "./deal-pricing";
import { ProductOptionsPicker } from "@/data/product-options";
import { useProductVariant } from "@/hooks/use-product-variant";
import { DealsSlider } from "./deals-slider";
import { usePublicCatalog } from "@/hooks/use-public-catalog";
import {
  getProductCategoryPriority,
  getProductFilterCategoryId,
  getProductsForFilterCategory,
  getVisibleProductCategories,
  isCatalogVisiblePricedProduct,
  isActiveDealProduct,
} from "@/data/shopping-categories";

export function ProductShowcase({
  layout = "grid",
  showCategoryFilters = true,
}: {
  layout?: "carousel" | "grid";
  showCategoryFilters?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [catalogProducts, setCatalogProducts] =
    useState<(Product & { featured?: boolean })[]>(products);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const { addItem } = useCart();
  const {
    selectedProduct: selectedDialogProduct,
    selectedVariant: selectedDialogVariant,
    selectVariant: selectDialogVariant,
  } = useProductVariant(selectedProduct ?? products[0]!);
  const publicCatalog = usePublicCatalog();
  const isGrid = layout === "grid";
  const catalogVisibleProducts = catalogProducts.filter(isCatalogVisiblePricedProduct);
  const visibleCategories = getVisibleProductCategories(
    catalogVisibleProducts,
    publicCatalog?.categories,
  );
  const availableProducts = catalogVisibleProducts.sort(
    (a, b) =>
      getProductCategoryPriority(a, visibleCategories) -
        getProductCategoryPriority(b, visibleCategories) ||
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      (b.price ?? 0) - (a.price ?? 0),
  );
  const activeDeals = availableProducts.filter(isActiveDealProduct);
  const categories = [
    { id: "all", label: "All Products" },
    ...(activeDeals.length ? [{ id: "deals", label: "Deals" }] : []),
    ...visibleCategories,
  ];

  useEffect(() => {
    fetch("/api/products")
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error("Unable to load products")),
      )
      .then((records: (Product & { featured?: boolean })[]) => {
        setCatalogProducts(records.map(withProductDefaults));
      })
      .catch(() => {
        toast.error("Unable to load the latest products. Showing the saved catalogue instead.");
      });
  }, []);

  const visibleProducts =
    selectedCategory === "deals"
      ? activeDeals
      : getProductsForFilterCategory(selectedCategory, availableProducts, visibleCategories);
  const pageSize = 24;
  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const pageProducts = visibleProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
    setCurrentPage(1);
  }, [selectedCategory]);

  useEffect(() => {
    if (selectedCategory === "deals" && !activeDeals.length) setSelectedCategory("all");
  }, [activeDeals.length, selectedCategory]);

  const scrollBy = (dir: number) => {
    trackRef.current?.scrollBy({
      left: dir * (trackRef.current.clientWidth * 0.7),
      behavior: "smooth",
    });
  };

  return (
    <section
      id="products"
      className="section-dark relative overflow-hidden !bg-white py-24 text-slate-900 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <SectionHeading
            align="left"
            className="[&_h2]:text-slate-900 [&_p]:text-slate-600 [&_span.inline-flex]:border-slate-200 [&_span.inline-flex]:bg-slate-50 [&_span.inline-flex]:text-emerald-700"
            eyebrow="Solar Product Showcase"
            title="Engineered for Better Energy"
            subtitle="Every component we supply is selected for output, durability and serviceability in Pakistani conditions. Browse products with current PKR prices."
          />
          {!isGrid ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scrollBy(-1)}
                aria-label="Previous products"
                className="glass flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:border-primary/50"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => scrollBy(1)}
                aria-label="Next products"
                className="glass flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:border-primary/50"
              >
                ›
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <DealsSlider products={activeDeals} />

      {showCategoryFilters ? (
        <div className="mx-auto mt-8 max-w-7xl px-5 lg:px-8">
          <div
            aria-label="Filter products by category"
            role="group"
            className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-slate-200 bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((category) => {
              const count =
                category.id === "all"
                  ? availableProducts.length
                  : category.id === "deals"
                    ? activeDeals.length
                    : availableProducts.filter(
                        (product) =>
                          getProductFilterCategoryId(product, visibleCategories) === category.id,
                      ).length;
              const isSelected = selectedCategory === category.id;

              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedCategory(category.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                    isSelected
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {category.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      isSelected ? "bg-slate-100 text-slate-600" : "bg-slate-200/70 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div
        ref={trackRef}
        id="product-results"
        className={
          isGrid
            ? "mx-auto mt-12 grid max-w-7xl auto-rows-fr grid-cols-1 gap-4 px-5 pb-6 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-5 lg:px-8 xl:grid-cols-5"
            : "mt-14 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-5 pb-6 [scrollbar-width:none] lg:px-8 [&::-webkit-scrollbar]:hidden"
        }
      >
        {pageProducts.map((product, i) => {
          const categoryLabel = publicCatalog?.categories.find(
            (category) =>
              getProductFilterCategoryId(product, visibleCategories) ===
              (category.slug?.trim() || category.id.trim()),
          )?.label;

          return (
            <Reveal
              key={product.id}
              delay={isGrid ? (i % 5) * 45 : i * 90}
              className={isGrid ? "h-full" : "w-[82vw] shrink-0 snap-start sm:w-[420px]"}
            >
              <ProductCard
                product={product}
                {...(categoryLabel ? { categoryLabel } : {})}
                onView={(selectedProduct) => {
                  setSelectedProduct(selectedProduct);
                  setDetailQuantity(1);
                }}
                onAdd={(selectedProduct) => {
                  addItem(selectedProduct);
                  toast.success("Added to cart");
                }}
              />
            </Reveal>
          );
        })}
      </div>
      {pageCount > 1 ? (
        <nav
          aria-label="Product pages"
          className="mx-auto mt-6 flex max-w-7xl items-center justify-center gap-4 px-5 lg:px-8"
        >
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            className="min-h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-700 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Previous
          </button>
          <span aria-live="polite" className="text-sm tabular-nums text-slate-600">
            Page {Math.min(currentPage, pageCount)} of {pageCount}
          </span>
          <button
            type="button"
            disabled={currentPage >= pageCount}
            onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
            className="min-h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-700 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next
          </button>
        </nav>
      ) : null}
      <Dialog
        open={selectedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
      >
        {selectedProduct ? (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl border border-border bg-background p-0 text-foreground sm:w-[calc(100%-3rem)]">
            <div className="grid sm:grid-cols-2">
              <div className="aspect-square overflow-hidden sm:aspect-auto sm:min-h-[28rem]">
                <img
                  src={selectedDialogProduct.image}
                  alt={selectedDialogProduct.alt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6 sm:p-8">
                <DialogHeader className="pr-8 text-left">
                  <DialogTitle className="font-display text-2xl">
                    {selectedDialogProduct.name}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed">
                    {selectedDialogProduct.summary}
                  </DialogDescription>
                </DialogHeader>
                <ProductOptionsPicker
                  groups={selectedDialogProduct.optionGroups}
                  variants={selectedDialogProduct.variants}
                  selectedVariant={selectedDialogVariant}
                  onSelect={selectDialogVariant}
                />
                {selectedDialogProduct.selectedVariant?.label ||
                selectedDialogProduct.model ||
                selectedDialogProduct.sku ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {selectedDialogProduct.selectedVariant?.label
                      ? `Variant: ${selectedDialogProduct.selectedVariant.label}`
                      : selectedDialogProduct.model
                        ? `Model: ${selectedDialogProduct.model}`
                        : `SKU: ${selectedDialogProduct.sku}`}
                  </p>
                ) : null}
                <p
                  className={`mt-1 text-xs font-medium ${
                    (selectedDialogProduct.stock ?? 0) > 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {(selectedDialogProduct.stock ?? 0) > 0 ? "In stock" : "Out of stock"}
                </p>
                <div className="mt-5">
                  <ProductPricing product={selectedDialogProduct} prominent />
                </div>
                <h3 className="mt-6 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Product details
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {selectedDialogProduct.specs.map((spec) => (
                    <li key={spec} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      {spec}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">Quantity</span>
                  <button
                    type="button"
                    onClick={() => setDetailQuantity((quantity) => Math.max(1, quantity - 1))}
                    aria-label="Decrease quantity"
                    className="grid h-9 w-9 place-items-center rounded-full border border-border transition-colors hover:border-primary/50"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-5 text-center text-sm tabular-nums">{detailQuantity}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQuantity((quantity) => quantity + 1)}
                    aria-label="Increase quantity"
                    className="grid h-9 w-9 place-items-center rounded-full border border-border transition-colors hover:border-primary/50"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <MagneticButton
                  type="button"
                  disabled={(selectedDialogProduct.stock ?? 0) <= 0}
                  className="mt-7 w-full"
                  onClick={() => {
                    addItem(selectedDialogProduct, detailQuantity);
                    toast.success("Added to cart");
                    setSelectedProduct(null);
                  }}
                >
                  {(selectedDialogProduct.stock ?? 0) > 0 ? "Add to Cart" : "Out of Stock"}
                </MagneticButton>
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </section>
  );
}
