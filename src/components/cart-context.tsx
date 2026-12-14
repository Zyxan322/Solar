import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { products, type Product } from "@/data/site";
import { applyProductVariant } from "@/data/product-variants";
import { getProductDisplayPrice } from "@/data/deals";

const STORAGE_KEY = "reinvent-energies-cart";

type StoredCartItem = {
  productId: string;
  quantity: number;
  variantId?: string;
  product?: Product;
};
export type CartItem = { product: Product; quantity: number; key: string };

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number | null;
  addItem: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readCart(): StoredCartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      throw new Error("Cart storage must contain a list.");
    }
    return parsed.flatMap((item) => {
      if (
        typeof item !== "object" ||
        item === null ||
        !("quantity" in item) ||
        typeof item.quantity !== "number" ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return [];
      }

      const product = products.find(
        (candidate) =>
          ("productId" in item && item.productId === candidate.id) ||
          ("productName" in item && item.productName === candidate.name),
      );
      const itemProduct =
        "product" in item && isProductSnapshot(item.product) ? item.product : product;
      if (!itemProduct) return [];
      const variantId =
        "variantId" in item && typeof item.variantId === "string" ? item.variantId : undefined;
      return [
        {
          productId: itemProduct.id,
          quantity: item.quantity,
          ...(variantId ? { variantId } : {}),
          product: itemProduct,
        },
      ];
    });
  } catch (error) {
    console.error("Unable to restore the saved cart.", error);
    window.localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function isProductSnapshot(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "categoryId" in value &&
    typeof value.categoryId === "string" &&
    "summary" in value &&
    typeof value.summary === "string" &&
    "specs" in value &&
    Array.isArray(value.specs) &&
    "image" in value &&
    typeof value.image === "string" &&
    "alt" in value &&
    typeof value.alt === "string"
  );
}

function getCartItemKey(item: Pick<StoredCartItem, "productId" | "variantId">) {
  return item.variantId ? `${item.productId}:${item.variantId}` : item.productId;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [storedItems, setStoredItems] = useState<StoredCartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStoredItems(readCart());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(storedItems));
    }
  }, [ready, storedItems]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncCart = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setStoredItems(event.newValue ? readCart() : []);
      }
    };
    window.addEventListener("storage", syncCart);
    return () => window.removeEventListener("storage", syncCart);
  }, []);

  const addItem = useCallback((product: Product, quantity = 1) => {
    const variantId = product.selectedVariant?.id;
    const key = getCartItemKey({
      productId: product.id,
      ...(variantId ? { variantId } : {}),
    });
    setStoredItems((current) => {
      const existing = current.find((item) => getCartItemKey(item) === key);
      if (existing) {
        return current.map((item) =>
          getCartItemKey(item) === key
            ? { ...item, quantity: item.quantity + quantity, product }
            : item,
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          quantity,
          ...(variantId ? { variantId } : {}),
          product,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((cartItemKey: string, quantity: number) => {
    setStoredItems((current) =>
      quantity <= 0
        ? current.filter((item) => getCartItemKey(item) !== cartItemKey)
        : current.map((item) =>
            getCartItemKey(item) === cartItemKey ? { ...item, quantity } : item,
          ),
    );
  }, []);

  const removeItem = useCallback(
    (cartItemKey: string) => setQuantity(cartItemKey, 0),
    [setQuantity],
  );
  const clearCart = useCallback(() => setStoredItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const items = storedItems.flatMap((item) => {
      const product = item.product ?? products.find(({ id }) => id === item.productId);
      if (!product) return [];
      const variant =
        item.variantId && product.variants
          ? product.variants.find((entry) => entry.id === item.variantId)
          : undefined;
      const selectedProduct = variant ? applyProductVariant(product, variant) : product;
      return [
        {
          product: selectedProduct,
          quantity: item.quantity,
          key: getCartItemKey(item),
        },
      ];
    });
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const total =
      items.length > 0 && items.every((item) => getProductDisplayPrice(item.product) !== undefined)
        ? items.reduce(
            (sum, item) => sum + (getProductDisplayPrice(item.product) ?? 0) * item.quantity,
            0,
          )
        : null;
    return { items, count, total, addItem, setQuantity, removeItem, clearCart };
  }, [storedItems, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider.");
  return context;
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(price);
}
