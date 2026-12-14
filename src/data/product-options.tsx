import type { ProductOptionGroup, ProductVariant } from "@/data/product-variants";

export function ProductOptionsPicker({
  groups = [],
  variants = [],
  selectedVariant,
  onSelect,
  compact = false,
}: {
  groups: ProductOptionGroup[] | undefined;
  variants: ProductVariant[] | undefined;
  selectedVariant: ProductVariant | undefined;
  onSelect: (variant: ProductVariant) => void;
  compact?: boolean;
}) {
  if (!groups.length || !variants.length) return null;

  return (
    <div className={compact ? "mt-3 space-y-2" : "mt-6 space-y-4"}>
      {groups.map((group) => (
        <fieldset key={group.name} className="min-w-0">
          <legend
            className={`mb-1.5 font-semibold text-slate-700 ${compact ? "text-[10px]" : "text-xs"}`}
          >
            {group.name}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {group.values.map((value) => {
              const matching = variants.filter(
                (variant) => variant.options?.[group.name] === value,
              );
              const available = matching.filter((variant) => Number(variant.stock) > 0);
              const isSelected = selectedVariant?.options?.[group.name] === value;
              const isSelectedOutOfStock = isSelected && Number(selectedVariant?.stock ?? 0) <= 0;
              const colorHex = matching.find((variant) => variant.colorHex)?.colorHex;
              const isColor = group.type === "color";
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={isColor ? `${group.name}: ${value}` : undefined}
                  title={!available.length ? `${value} - out of stock` : value}
                  onClick={() => {
                    const selectedOptions = selectedVariant?.options ?? {};
                    const preferred = matching.find((variant) =>
                      groups.every(
                        (candidate) =>
                          candidate.name === group.name ||
                          variant.options?.[candidate.name] === selectedOptions[candidate.name],
                      ),
                    );
                    const next = preferred ?? available[0] ?? matching[0];
                    if (next) onSelect(next);
                  }}
                  className={`${
                    compact ? "min-h-7 px-2 text-[10px]" : "min-h-9 px-3 text-xs"
                  } inline-flex items-center justify-center rounded-full border font-medium transition-colors ${
                    isSelected
                      ? isSelectedOutOfStock
                        ? "border-red-600 bg-red-50 text-red-700 ring-1 ring-red-600/15"
                        : "border-emerald-700 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-700/15"
                      : available.length
                        ? "border-slate-300 bg-white text-slate-700 hover:border-emerald-700/60"
                        : "border-red-300 bg-red-50/50 text-red-700 hover:border-red-600"
                  } ${isColor && !compact ? "gap-2" : ""}`}
                >
                  {isColor ? (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-400"
                      style={colorHex ? { backgroundColor: colorHex } : undefined}
                    />
                  ) : null}
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
