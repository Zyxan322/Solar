import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Tags,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import logoImage from "@/assets/logo.jpg";
import { getDealPricing } from "@/data/deals";
import type { ProductOptionGroup, ProductVariant } from "@/data/product-variants";

type Product = {
  id: string;
  name: string;
  categoryId: string;
  brandId?: string;
  model?: string;
  sku?: string;
  summary: string;
  description?: string;
  specs: string[];
  specifications: Record<string, string>;
  price?: number;
  isDeal?: boolean;
  dealPrice?: number;
  dealBadge?: string;
  currency: string;
  contactForPrice: boolean;
  showPrice: boolean;
  status: "published" | "draft";
  featured: boolean;
  stock: number;
  hasVariants?: boolean;
  optionGroups?: ProductOptionGroup[];
  variants?: ProductVariant[];
  lowStock: number;
  alt: string;
  image: string;
};

type CatalogBrand = {
  id: string;
  name: string;
  status: "active" | "draft";
  logo?: string;
  website?: string;
};
type CatalogCategory = { id: string; label: string; status: "active" | "draft" };
type SiteSettings = {
  companyName: string;
  tagline: string;
  phone: string;
  additionalPhone: string;
  whatsapp: string;
  email: string;
  address: string;
  headOfficeAddress: string;
  logo: string;
  currency: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  youtube: string;
  seoTitle: string;
  seoDescription: string;
};
type AdminAccount = { username: string; email: string };

const emptyProduct: Partial<Product> = {
  name: "",
  categoryId: "solar-panels",
  summary: "",
  specs: [],
  specifications: {},
  currency: "PKR",
  contactForPrice: false,
  showPrice: true,
  status: "draft",
  featured: false,
  stock: 0,
  lowStock: 5,
  alt: "",
  isDeal: false,
  dealBadge: "DEAL",
};

const quickOptionNames = ["Wattage", "Rating", "Capacity", "Poles", "Color", "Phase"];

function getProductWatts(name: string) {
  return name.match(/\b(\d+(?:\.\d+)?)\s*(?:w|watts?)\b/i)?.[1] ?? "";
}

function getPanelType(product: Product, category: string) {
  const details = [product.name, product.summary, ...product.specs, category].join(" ");
  if (/\bbifacial\b/i.test(details)) return "Bifacial";
  if (/\bn[\s-]?type\b/i.test(details)) return "N-Type";
  if (/\b3rd\s*gen\b|\bthird\s*gen\b|\btopcon\b|\bmono(?:crystalline)?\b/i.test(details)) {
    return "3rd Gen / TOPCon / Mono";
  }
  return "General";
}

function getVariantCombinations(groups: ProductOptionGroup[]) {
  return groups.reduce<Record<string, string>[]>(
    (combinations, group) =>
      combinations.flatMap((combination) =>
        group.values.map((value) => ({ ...combination, [group.name]: value })),
      ),
    [{}],
  );
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: ShoppingBag },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "brands", label: "Brands", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

export function AdminApp() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [email, setEmail] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "forgot" | "reset">("login");
  const [resetCode, setResetCode] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [active, setActive] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editor, setEditor] = useState<Partial<Product> | null>(null);
  const [bulkWattageOpen, setBulkWattageOpen] = useState(false);
  const [bulkWattageSearch, setBulkWattageSearch] = useState("");
  const [bulkRates, setBulkRates] = useState<Record<string, string>>({});
  const [savingBulkRates, setSavingBulkRates] = useState(false);
  const [pricingMode, setPricingMode] = useState<"manual" | "perWatt">("manual");
  const [watts, setWatts] = useState("");
  const [ratePerWatt, setRatePerWatt] = useState("");
  const [customWatts, setCustomWatts] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [syncingProducts, setSyncingProducts] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [brands, setBrands] = useState<CatalogBrand[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);

  const imagePreview = useMemo(
    () => (selectedImage ? URL.createObjectURL(selectedImage) : null),
    [selectedImage],
  );
  const isModalOpen = Boolean(editor) || bulkWattageOpen;

  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    if (!isModalOpen) return;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previousDocumentOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [isModalOpen]);

  const openProductEditor = (product: Partial<Product>) => {
    setSelectedImage(null);
    setPricingMode("manual");
    setWatts(getProductWatts(product.name || ""));
    setRatePerWatt("");
    setCustomWatts(false);
    setEditor(product);
  };

  const closeProductEditor = () => {
    setSelectedImage(null);
    setEditor(null);
  };

  const refreshCatalog = () => {
    fetch("/api/admin/catalog")
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          data: {
            brands: CatalogBrand[];
            categories: CatalogCategory[];
            settings: SiteSettings;
          } | null,
        ) => {
          if (!data) return;
          setBrands(data.brands);
          setCategories(data.categories);
          setSettings(data.settings);
        },
      );
  };

  useEffect(() => {
    fetch("/api/admin/session")
      .then((response) => response.json())
      .then((data: { authenticated: boolean }) => setAuthenticated(data.authenticated))
      .catch(() => setAuthenticated(false));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    refreshCatalog();
    fetch("/api/admin/account")
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error("Unable to load admin account")),
      )
      .then((data: AdminAccount) => {
        setAccount(data);
        setNewUsername(data.username);
        setNewEmail(data.email);
      })
      .catch((error: Error) => toast.error(error.message));
    fetch("/api/admin/products")
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load products");
        return response.json();
      })
      .then((data: Product[]) => setProducts(data))
      .catch((error) => toast.error(error.message));
  }, [authenticated]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: email, password }),
      });
      if (!response.ok) {
        const body = await response.json();
        toast.error(body.error || "Login failed");
        return;
      }
      setAuthenticated(true);
      toast.success("Welcome to the admin dashboard");
    } catch {
      toast.error("Could not reach the server to sign in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const requestPasswordReset = async (event: FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "request-code", email }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(result.error || "Unable to request password reset.");
        return;
      }
      setAuthMode("reset");
      toast.success("If that email is registered, a reset code has been sent.");
    } catch {
      toast.error("Could not reach the server to request a reset code.");
    } finally {
      setLoggingIn(false);
    }
  };

  const resetAdminPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (resetPassword !== resetConfirm) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    if (resetPassword.length < 12) {
      toast.error("New password must be at least 12 characters.");
      return;
    }
    setLoggingIn(true);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          email,
          code: resetCode,
          newPassword: resetPassword,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(result.error || "Unable to reset password.");
        return;
      }
      setPassword("");
      setResetCode("");
      setResetPassword("");
      setResetConfirm("");
      setAuthMode("login");
      toast.success("Password reset. Sign in with your new password.");
    } catch {
      toast.error("Could not reach the server to reset your password.");
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthenticated(false);
  };

  const sendAccountCode = async (event: FormEvent) => {
    event.preventDefault();
    setAccountBusy(true);
    try {
      const response = await fetch("/api/admin/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "send-code",
          currentPassword,
          newEmail:
            newEmail.trim() && newEmail.trim().toLowerCase() !== account?.email.toLowerCase()
              ? newEmail.trim()
              : undefined,
        }),
      });
      const result = (await response.json()) as { error?: string; recipient?: string };
      if (!response.ok) {
        toast.error(result.error || "Could not send verification code");
        return;
      }
      setCodeSent(true);
      toast.success(`Verification code sent to ${result.recipient}`);
    } catch {
      toast.error("Could not reach the server to send a verification code.");
    } finally {
      setAccountBusy(false);
    }
  };

  const changeAdminAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (!account) return;
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    if (newPassword && newPassword.length < 12) {
      toast.error("New password must be at least 12 characters.");
      return;
    }
    if (newUsername.trim() === account.username && !newPassword) {
      toast.error("Enter a new username or password.");
      return;
    }
    setAccountBusy(true);
    try {
      const response = await fetch("/api/admin/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "update",
          code: emailCode,
          username: newUsername.trim() === account.username ? undefined : newUsername.trim(),
          email:
            newEmail.trim().toLowerCase() === account.email.toLowerCase()
              ? undefined
              : newEmail.trim(),
          newPassword: newPassword || undefined,
        }),
      });
      const result = (await response.json()) as AdminAccount & { error?: string };
      if (!response.ok) {
        toast.error(result.error || "Could not update account");
        return;
      }
      setAccount(result);
      setNewUsername(result.username);
      setNewEmail(result.email);
      setEmail(result.username);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setEmailCode("");
      setCodeSent(false);
      if (newPassword) setAuthenticated(false);
      toast.success("Admin account updated. Use the new credentials next time you sign in.");
    } catch {
      toast.error("Could not reach the server to update the admin account.");
    } finally {
      setAccountBusy(false);
    }
  };

  const saveProduct = async (event: FormEvent) => {
    event.preventDefault();
    if (!editor) return;
    const wattsValue = Number(watts);
    const rateValue = Number(ratePerWatt);
    const calculatedPrice = Math.round(wattsValue * rateValue);
    if (pricingMode === "perWatt") {
      if (
        !Number.isFinite(wattsValue) ||
        wattsValue <= 0 ||
        !Number.isFinite(rateValue) ||
        rateValue < 0 ||
        !Number.isFinite(calculatedPrice)
      ) {
        toast.error("Enter valid watts and a non-negative rate per watt before saving.");
        return;
      }
    }
    const productToSave =
      pricingMode === "perWatt" ? { ...editor, price: calculatedPrice } : editor;
    if (productToSave.hasVariants) {
      const groups = (productToSave.optionGroups ?? []).filter(
        (group) => group.name.trim() && group.values.some((value) => value.trim()),
      );
      if (!groups.length || !productToSave.variants?.length) {
        toast.error("Add an option group and generate at least one variant before saving.");
        return;
      }
    }
    if (productToSave.isDeal && !getDealPricing(productToSave)) {
      toast.error("Enter a deal price lower than the regular price before saving.");
      return;
    }
    const existing = Boolean(editor.id);
    setSavingProduct(true);
    try {
      let productImage = editor.image;
      if (selectedImage) {
        const formData = new FormData();
        formData.set("file", selectedImage);
        const uploadResponse = await fetch("/api/admin/uploads", {
          method: "POST",
          body: formData,
        });
        const uploadResult = (await uploadResponse.json()) as { url?: string; error?: string };
        if (!uploadResponse.ok || !uploadResult.url) {
          throw new Error(uploadResult.error || "Unable to upload product image");
        }
        productImage = uploadResult.url;
      }

      const response = await fetch(
        existing ? `/api/admin/products/${editor.id}` : "/api/admin/products",
        {
          method: existing ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...productToSave, image: productImage || "" }),
        },
      );
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error || "Unable to save product");
      }
      const saved = (await response.json()) as Product;
      setProducts((current) =>
        existing
          ? current.map((product) => (product.id === saved.id ? saved : product))
          : [saved, ...current],
      );
      closeProductEditor();
      toast.success(existing ? "Product updated" : "Product created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save product");
    } finally {
      setSavingProduct(false);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;
    const response = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (response.ok) {
      setProducts((current) => current.filter((product) => product.id !== id));
      toast.success("Product deleted");
    }
  };

  const syncPublishedProducts = async () => {
    setSyncingProducts(true);
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const result = (await response.json()) as {
        products?: Product[];
        updated?: number;
        publishedCount?: number;
        error?: string;
      };
      if (!response.ok || !result.products) {
        throw new Error(result.error || "Unable to sync published products");
      }
      setProducts(result.products);
      toast.success(
        `Synced ${result.updated ?? 0} products. ${result.publishedCount ?? 0} published products revalidated.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sync published products");
    } finally {
      setSyncingProducts(false);
    }
  };

  const bulkAction = async (changes: Record<string, unknown>): Promise<void> => {
    if (!selected.size) return;
    const response = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: [...selected], changes }),
    });
    if (!response.ok) {
      toast.error("Bulk update failed");
      return;
    }
    setProducts((current) =>
      current.map((product) =>
        selected.has(product.id) ? ({ ...product, ...changes } as Product) : product,
      ),
    );
    setSelected(new Set());
    toast.success("Selected products updated");
  };

  const saveCatalog = async (
    nextBrands = brands,
    nextCategories = categories,
    nextSettings = settings,
  ) => {
    const response = await fetch("/api/admin/catalog", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        brands: nextBrands,
        categories: nextCategories,
        settings: nextSettings,
      }),
    });
    if (!response.ok) return false;
    const data = (await response.json()) as {
      brands: CatalogBrand[];
      categories: CatalogCategory[];
      settings: SiteSettings;
    };
    setBrands(data.brands);
    setCategories(data.categories);
    setSettings(data.settings);
    return true;
  };

  const updateInventory = async (productId: string, stock: number) => {
    const response = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: [productId], changes: { stock } }),
    });
    if (response.ok) toast.success("Inventory updated");
  };

  const updateDealStatus = async (product: Product, isDeal: boolean) => {
    if (isDeal && !getDealPricing({ ...product, isDeal })) {
      toast.error("Set a deal price lower than the regular price to activate this deal.");
      openProductEditor(product);
      return;
    }
    const response = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: [product.id], changes: { isDeal } }),
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      toast.error(result.error || "Unable to update deal status");
      return;
    }
    setProducts((current) =>
      current.map((entry) => (entry.id === product.id ? { ...entry, isDeal } : entry)),
    );
    toast.success(isDeal ? "Deal activated" : "Deal deactivated");
  };

  const exportCsv = () => {
    const header = [
      "id",
      "name",
      "categoryId",
      "brandId",
      "model",
      "sku",
      "price",
      "stock",
      "status",
    ];
    const rows = products.map((product) =>
      header
        .map((key) => JSON.stringify((product as unknown as Record<string, unknown>)[key] ?? ""))
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reinvent-energies-products.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const visibleProducts = useMemo(
    () => products.filter((product) => product.name.toLowerCase().includes(search.toLowerCase())),
    [products, search],
  );
  const wattageGroups = useMemo(() => {
    const groups = new Map<
      string,
      { key: string; brand: string; panelType: string; watts: number; products: Product[] }
    >();
    for (const product of products) {
      const brand = brands.find((entry) => entry.id === product.brandId)?.name || "Unbranded";
      const category =
        categories.find((entry) => entry.id === product.categoryId)?.label || product.categoryId;
      const panelType = getPanelType(product, category);
      const watts = Number(
        getProductWatts(
          [product.name, product.summary, ...product.specs].filter(Boolean).join(" "),
        ),
      );
      if (!Number.isFinite(watts) || watts <= 0) continue;
      const key = JSON.stringify([brand, panelType, watts]);
      const group = groups.get(key);
      if (group) {
        group.products.push(product);
      } else {
        groups.set(key, { key, brand, panelType, watts, products: [product] });
      }
    }
    return [...groups.values()].sort(
      (left, right) =>
        left.brand.localeCompare(right.brand) ||
        left.panelType.localeCompare(right.panelType) ||
        left.watts - right.watts,
    );
  }, [products, brands, categories]);
  const productsNeedingWattage = useMemo(
    () =>
      products.filter(
        (product) =>
          !Number(
            getProductWatts(
              [product.name, product.summary, ...product.specs].filter(Boolean).join(" "),
            ),
          ),
      ),
    [products],
  );
  const filteredWattageGroups = useMemo(() => {
    const query = bulkWattageSearch.trim().toLowerCase();
    return wattageGroups.filter((group) =>
      `${group.brand} ${group.panelType} ${group.watts}`.toLowerCase().includes(query),
    );
  }, [wattageGroups, bulkWattageSearch]);
  const filteredNeedsWattage = useMemo(() => {
    const query = bulkWattageSearch.trim().toLowerCase();
    return productsNeedingWattage.filter((product) => {
      const brand = brands.find((entry) => entry.id === product.brandId)?.name || "Unbranded";
      const category =
        categories.find((entry) => entry.id === product.categoryId)?.label || product.categoryId;
      return `${brand} ${getPanelType(product, category)} ${product.name}`
        .toLowerCase()
        .includes(query);
    });
  }, [productsNeedingWattage, brands, categories, bulkWattageSearch]);

  const saveBulkWattageRates = async () => {
    const updates = wattageGroups.flatMap((group) => {
      const rateText = bulkRates[group.key]?.trim();
      if (!rateText) return [];
      const rate = Number(rateText);
      const price = Math.round(group.watts * rate);
      if (!Number.isFinite(rate) || rate < 0 || !Number.isFinite(price)) {
        return [{ group, price: NaN }];
      }
      return [{ group, price }];
    });
    if (!updates.length) {
      toast.error("Enter a rate per watt for at least one group.");
      return;
    }
    if (updates.some((update) => !Number.isFinite(update.price))) {
      toast.error("Enter valid non-negative rates per watt.");
      return;
    }
    setSavingBulkRates(true);
    let updatedProducts = 0;
    const errors: string[] = [];
    try {
      for (const { group, price } of updates) {
        try {
          const response = await fetch("/api/admin/products", {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              ids: group.products.map((product) => product.id),
              changes: { price },
            }),
          });
          if (!response.ok) {
            const result = (await response.json()) as { error?: string };
            throw new Error(result.error || "Unable to update product prices");
          }
          const groupProductIds = new Set(group.products.map((product) => product.id));
          setProducts((current) =>
            current.map((product) =>
              groupProductIds.has(product.id) ? { ...product, price } : product,
            ),
          );
          updatedProducts += group.products.length;
        } catch (error) {
          errors.push(error instanceof Error ? error.message : "Unable to update product prices");
        }
      }
      if (errors.length) {
        toast.error(`${updatedProducts} products updated; ${errors.length} groups failed.`);
      } else {
        toast.success(`Updated prices for ${updatedProducts} products.`);
        setBulkWattageOpen(false);
      }
    } finally {
      setSavingBulkRates(false);
    }
  };

  const published = products.filter((product) => product.status === "published").length;
  const drafts = products.length - published;
  const outOfStock = products.filter((product) => product.stock <= 0).length;

  if (authenticated === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,#064e3b_0,#020617_42%,#020617_100%)] px-4">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-950/90 p-7 text-white shadow-2xl sm:p-9">
          <img
            src={logoImage}
            alt="Reinvent Energies"
            className="mx-auto h-16 w-16 rounded-2xl bg-white object-contain p-1"
          />
          <p className="mt-6 text-center text-xs font-bold tracking-[0.24em] text-emerald-400">
            REINVENT ENERGIES
          </p>
          <h1 className="mt-2 text-center text-2xl font-semibold">
            {authMode === "login"
              ? "Admin sign in"
              : authMode === "forgot"
                ? "Forgot password"
                : "Reset password"}
          </h1>
          <form
            onSubmit={
              authMode === "login"
                ? login
                : authMode === "forgot"
                  ? requestPasswordReset
                  : resetAdminPassword
            }
            className="mt-8 space-y-4"
          >
            <label className="block text-sm font-medium text-slate-300">
              {authMode === "login" ? "Username or email" : "Admin email"}
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type={authMode === "login" ? "text" : "email"}
                autoComplete={authMode === "login" ? "username" : "email"}
                required
                readOnly={authMode === "reset"}
                className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-white outline-none focus:border-emerald-500 read-only:opacity-70"
              />
            </label>
            {authMode === "login" ? (
              <label className="block text-sm font-medium text-slate-300">
                Password
                <div className="mt-2 flex rounded-xl border border-white/10 bg-white/5 focus-within:border-emerald-500">
                  <input
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    className="h-12 min-w-0 flex-1 bg-transparent px-4 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="px-3 text-slate-400"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </label>
            ) : null}
            {authMode === "reset" ? (
              <>
                <label className="block text-sm font-medium text-slate-300">
                  Email code
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                    value={resetCode}
                    onChange={(event) =>
                      setResetCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 tracking-[0.3em] text-white outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-300">
                  New password (minimum 12 characters)
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={resetPassword}
                    onChange={(event) => setResetPassword(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-white outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-300">
                  Confirm new password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={resetConfirm}
                    onChange={(event) => setResetConfirm(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-white outline-none focus:border-emerald-500"
                  />
                </label>
              </>
            ) : null}
            <button
              disabled={loggingIn}
              className="h-12 w-full rounded-xl bg-emerald-600 font-semibold hover:bg-emerald-500 disabled:opacity-60"
            >
              {loggingIn
                ? "Please wait..."
                : authMode === "login"
                  ? "Sign in"
                  : authMode === "forgot"
                    ? "Send reset code"
                    : "Reset password"}
            </button>
            {authMode === "login" ? (
              <button
                type="button"
                onClick={() => setAuthMode("forgot")}
                className="w-full text-sm text-emerald-300 hover:text-white"
              >
                Forgot password?
              </button>
            ) : null}
            {authMode !== "login" ? (
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="w-full text-sm text-emerald-300 hover:text-white"
              >
                Back to sign in
              </button>
            ) : null}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {sidebarOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-white transition-transform lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-20 items-center gap-3 px-5">
          <img
            src={logoImage}
            alt="Reinvent Energies"
            className="h-11 w-11 rounded-xl bg-white object-contain p-1"
          />
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-emerald-400">REINVENT</p>
            <p className="text-sm font-semibold">Administration</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActive(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${active === item.id ? "bg-emerald-600 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <button
          onClick={logout}
          className="m-3 flex h-11 items-center gap-3 rounded-xl px-3 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
          <button
            className="grid h-10 w-10 place-items-center rounded-lg border lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs text-slate-500">Reinvent Energies</p>
            <h1 className="text-lg font-semibold">
              {navItems.find((item) => item.id === active)?.label}
            </h1>
          </div>
          <button
            onClick={() => openProductEditor(emptyProduct)}
            className="ml-auto inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <PackagePlus className="h-4 w-4" />
            <span className="hidden sm:inline">Add product</span>
          </button>
        </header>

        <main className="p-4 sm:p-7">
          {active === "dashboard" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ["Total products", products.length, "Catalog"],
                  ["Published", published, "Live"],
                  ["Drafts", drafts, "Needs review"],
                  ["Out of stock", outOfStock, "Action required"],
                ].map(([label, value, note]) => (
                  <div
                    key={String(label)}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <p className="text-sm text-slate-500">{label}</p>
                    <div className="mt-2 flex items-end justify-between">
                      <strong className="text-3xl">{value}</strong>
                      <span className="text-xs text-emerald-700">{note}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold">Recently added</h2>
                    <button
                      onClick={() => setActive("products")}
                      className="text-sm font-medium text-emerald-700"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 divide-y">
                    {products.slice(0, 6).map((product) => (
                      <button
                        key={product.id}
                        onClick={() => openProductEditor(product)}
                        className="flex w-full items-center gap-3 py-3 text-left"
                      >
                        <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-800">
                          {product.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.categoryId}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="font-semibold">Quick actions</h2>
                  <div className="mt-4 grid gap-2">
                    <button
                      onClick={() => openProductEditor(emptyProduct)}
                      className="flex h-12 items-center gap-3 rounded-xl border px-4 text-sm font-medium hover:border-emerald-300"
                    >
                      <PackagePlus className="h-4 w-4 text-emerald-700" />
                      Add product
                    </button>
                    <button
                      onClick={exportCsv}
                      className="flex h-12 items-center gap-3 rounded-xl border px-4 text-sm font-medium hover:border-emerald-300"
                    >
                      <Upload className="h-4 w-4 text-emerald-700" />
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {active === "products" || active === "inventory" ? (
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
                <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border px-3 sm:max-w-sm">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products"
                    className="min-w-0 flex-1 text-sm outline-none"
                  />
                </div>
                {selected.size ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => bulkAction({ status: "published" })}
                      className="h-9 rounded-lg border px-3 text-xs font-semibold"
                    >
                      Publish
                    </button>
                    <button
                      onClick={() => bulkAction({ status: "draft" })}
                      className="h-9 rounded-lg border px-3 text-xs font-semibold"
                    >
                      Unpublish
                    </button>
                  </div>
                ) : null}
                {active === "products" ? (
                  <>
                    <button
                      onClick={() => {
                        setBulkWattageSearch("");
                        setBulkWattageOpen(true);
                      }}
                      className="h-10 rounded-lg border px-3 text-xs font-semibold"
                    >
                      Bulk Wattage Rates
                    </button>
                    <button
                      onClick={syncPublishedProducts}
                      disabled={syncingProducts}
                      className="h-10 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`mr-2 inline h-4 w-4 ${syncingProducts ? "animate-spin" : ""}`}
                      />
                      {syncingProducts ? "Syncing..." : "Sync published"}
                    </button>
                  </>
                ) : null}
                <button
                  onClick={exportCsv}
                  className="ml-auto h-10 rounded-lg border px-3 text-xs font-semibold"
                >
                  <Upload className="mr-2 inline h-4 w-4" />
                  Export
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3">
                        <input
                          type="checkbox"
                          onChange={(event) =>
                            setSelected(
                              event.target.checked
                                ? new Set(visibleProducts.map((product) => product.id))
                                : new Set(),
                            )
                          }
                        />
                      </th>
                      <th className="px-2 py-3">Product</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Price</th>
                      <th className="px-3 py-3">On deal</th>
                      <th className="px-3 py-3">Stock</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {visibleProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(product.id)}
                            onChange={(event) =>
                              setSelected((current) => {
                                const next = new Set(current);
                                if (event.target.checked) next.add(product.id);
                                else next.delete(product.id);
                                return next;
                              })
                            }
                          />
                        </td>
                        <td className="px-2 py-3">
                          <button
                            onClick={() => openProductEditor(product)}
                            className="max-w-[260px] truncate font-medium hover:text-emerald-700"
                          >
                            {product.name}
                          </button>
                          <p className="text-xs text-slate-500">
                            {product.sku || product.model || product.id}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          {categories.find((category) => category.id === product.categoryId)
                            ?.label || product.categoryId}
                        </td>
                        <td className="px-3 py-3">
                          {product.price
                            ? `${product.currency} ${product.price.toLocaleString("en-PK")}`
                            : "On request"}
                        </td>
                        <td className="px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label={`${product.isDeal ? "Deactivate" : "Activate"} deal for ${product.name}`}
                            checked={product.isDeal ?? false}
                            onChange={(event) => updateDealStatus(product, event.target.checked)}
                          />
                        </td>
                        <td className="px-3 py-3">
                          {active === "inventory" ? (
                            <input
                              type="number"
                              value={product.stock}
                              onChange={(event) => {
                                const stock = Number(event.target.value);
                                setProducts((current) =>
                                  current.map((entry) =>
                                    entry.id === product.id ? { ...entry, stock } : entry,
                                  ),
                                );
                              }}
                              onBlur={() => updateInventory(product.id, product.stock)}
                              className="h-9 w-20 rounded-lg border px-2"
                            />
                          ) : (
                            product.stock
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                          >
                            {product.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => openProductEditor(product)}
                            className="text-xs font-semibold text-emerald-700"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {active === "categories" ? (
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="font-semibold">Product categories</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Changes appear on public category navigation and filters.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const label = window.prompt("Category name");
                    if (!label?.trim()) return;
                    const id = label
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "");
                    const next = [
                      ...categories,
                      { id, label: label.trim(), status: "active" as const },
                    ];
                    saveCatalog(brands, next, settings).then(
                      (ok) => ok && toast.success("Category added"),
                    );
                  }}
                  className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white"
                >
                  Add category
                </button>
              </div>
              <div className="divide-y">
                {categories.map((category) => (
                  <div key={category.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{category.label}</p>
                      <p className="text-xs text-slate-500">{category.id}</p>
                    </div>
                    <button
                      onClick={() => {
                        const label = window.prompt("Category name", category.label)?.trim();
                        if (!label) return;
                        const next = categories.map((entry) =>
                          entry.id === category.id ? { ...entry, label } : entry,
                        );
                        saveCatalog(brands, next, settings).then(
                          (ok) => ok && toast.success("Category updated"),
                        );
                      }}
                      className="h-9 rounded-lg border px-3 text-sm font-medium"
                    >
                      Edit
                    </button>
                    <select
                      value={category.status}
                      onChange={(event) => {
                        const next = categories.map((entry) =>
                          entry.id === category.id
                            ? { ...entry, status: event.target.value as "active" | "draft" }
                            : entry,
                        );
                        saveCatalog(brands, next, settings).then(
                          (ok) => ok && toast.success("Category updated"),
                        );
                      }}
                      className="h-9 rounded-lg border px-3 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="draft">Hidden</option>
                    </select>
                    <button
                      onClick={() => {
                        if (!window.confirm(`Delete ${category.label}?`)) return;
                        const next = categories.filter((entry) => entry.id !== category.id);
                        saveCatalog(brands, next, settings).then(
                          (ok) => ok && toast.success("Category deleted"),
                        );
                      }}
                      className="h-9 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {active === "brands" ? (
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="font-semibold">Brands</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage the product brand dropdown and public brand filters.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const name = window.prompt("Brand name");
                    if (!name?.trim()) return;
                    const id = name
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "");
                    const next = [...brands, { id, name: name.trim(), status: "active" as const }];
                    saveCatalog(next, categories, settings).then(
                      (ok) => ok && toast.success("Brand added"),
                    );
                  }}
                  className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white"
                >
                  Add brand
                </button>
              </div>
              <div className="grid gap-3 p-4 md:grid-cols-2">
                {brands.map((brand) => (
                  <div key={brand.id} className="rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100 text-sm font-bold text-emerald-800">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{brand.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {brand.website || brand.id}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => {
                          const name = window.prompt("Brand name", brand.name)?.trim();
                          if (!name) return;
                          const website = window.prompt("Brand website", brand.website || "");
                          const next = brands.map((entry) => {
                            if (entry.id !== brand.id) return entry;
                            const { website: _previousWebsite, ...brandWithoutWebsite } = entry;
                            return {
                              ...brandWithoutWebsite,
                              name,
                              ...(website === null
                                ? entry.website
                                  ? { website: entry.website }
                                  : {}
                                : { website: website.trim() }),
                            };
                          });
                          saveCatalog(next, categories, settings).then(
                            (ok) => ok && toast.success("Brand updated"),
                          );
                        }}
                        className="h-9 flex-1 rounded-lg border text-sm font-medium"
                      >
                        Edit
                      </button>
                      <select
                        value={brand.status}
                        onChange={(event) => {
                          const next = brands.map((entry) =>
                            entry.id === brand.id
                              ? { ...entry, status: event.target.value as "active" | "draft" }
                              : entry,
                          );
                          saveCatalog(next, categories, settings).then(
                            (ok) => ok && toast.success("Brand status updated"),
                          );
                        }}
                        className="h-9 flex-1 rounded-lg border px-2 text-sm"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Hidden</option>
                      </select>
                      <button
                        onClick={() => {
                          if (!window.confirm(`Delete ${brand.name}?`)) return;
                          const next = brands.filter((entry) => entry.id !== brand.id);
                          saveCatalog(next, categories, settings).then(
                            (ok) => ok && toast.success("Brand deleted"),
                          );
                        }}
                        className="h-9 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {active === "analytics" ? (
            <section className="grid gap-4 md:grid-cols-3">
              {[
                [
                  "Published products",
                  products.filter((product) => product.status === "published").length,
                ],
                [
                  "Category count",
                  categories.filter((category) => category.status === "active").length,
                ],
                ["Brand count", brands.filter((brand) => brand.status === "active").length],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <strong className="mt-2 block text-3xl">{value}</strong>
                </div>
              ))}
            </section>
          ) : null}

          {active === "settings" && settings ? (
            <div className="space-y-5">
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (await saveCatalog(brands, categories, settings))
                    toast.success("Website settings saved");
                  else toast.error("Unable to save settings");
                }}
                className="space-y-5"
              >
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="font-semibold">Company identity</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Company name
                      <input
                        value={settings.companyName}
                        onChange={(event) =>
                          setSettings({ ...settings, companyName: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Tagline
                      <input
                        value={settings.tagline}
                        onChange={(event) =>
                          setSettings({ ...settings, tagline: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="sm:col-span-2 text-sm font-medium">
                      Website logo
                      <div className="mt-2 flex items-center gap-3 rounded-lg border p-3">
                        <img
                          src={logoImage}
                          alt="Current Reinvent Energies logo"
                          className="h-16 w-16 rounded-lg bg-white object-contain"
                        />
                        <div>
                          <p className="font-medium">Reinvent Energies logo</p>
                          <p className="text-xs text-slate-500">
                            The existing brand logo is active across the website.
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="font-semibold">Contact & address</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Primary phone
                      <input
                        value={settings.phone}
                        onChange={(event) =>
                          setSettings({ ...settings, phone: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Additional phone
                      <input
                        value={settings.additionalPhone}
                        onChange={(event) =>
                          setSettings({ ...settings, additionalPhone: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      WhatsApp
                      <input
                        value={settings.whatsapp}
                        onChange={(event) =>
                          setSettings({ ...settings, whatsapp: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Business email
                      <input
                        type="email"
                        value={settings.email}
                        onChange={(event) =>
                          setSettings({ ...settings, email: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium sm:col-span-2">
                      Office address
                      <textarea
                        rows={2}
                        value={settings.address}
                        onChange={(event) =>
                          setSettings({ ...settings, address: event.target.value })
                        }
                        className="mt-2 w-full rounded-lg border px-3 py-2"
                      />
                    </label>
                    <label className="text-sm font-medium sm:col-span-2">
                      Head office address
                      <textarea
                        rows={2}
                        value={settings.headOfficeAddress}
                        onChange={(event) =>
                          setSettings({ ...settings, headOfficeAddress: event.target.value })
                        }
                        className="mt-2 w-full rounded-lg border px-3 py-2"
                      />
                    </label>
                  </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="font-semibold">Regional, SEO & social</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Default currency
                      <select
                        value={settings.currency}
                        onChange={(event) =>
                          setSettings({ ...settings, currency: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      >
                        <option value="PKR">PKR</option>
                        <option value="USD">USD</option>
                      </select>
                    </label>
                    <label className="text-sm font-medium">
                      Facebook
                      <input
                        value={settings.facebook}
                        onChange={(event) =>
                          setSettings({ ...settings, facebook: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Instagram
                      <input
                        value={settings.instagram}
                        onChange={(event) =>
                          setSettings({ ...settings, instagram: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      LinkedIn
                      <input
                        value={settings.linkedin}
                        onChange={(event) =>
                          setSettings({ ...settings, linkedin: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      YouTube
                      <input
                        value={settings.youtube}
                        onChange={(event) =>
                          setSettings({ ...settings, youtube: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium sm:col-span-2">
                      SEO title
                      <input
                        value={settings.seoTitle}
                        onChange={(event) =>
                          setSettings({ ...settings, seoTitle: event.target.value })
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium sm:col-span-2">
                      SEO description
                      <textarea
                        rows={3}
                        value={settings.seoDescription}
                        onChange={(event) =>
                          setSettings({ ...settings, seoDescription: event.target.value })
                        }
                        className="mt-2 w-full rounded-lg border px-3 py-2"
                      />
                    </label>
                  </div>
                </section>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white"
                  >
                    Save website settings
                  </button>
                </div>
              </form>
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-semibold">Admin account & security</h2>
                <p className="mt-1 text-sm text-slate-500">
                  A one-time code will be sent to your verified recovery email before account
                  changes are applied.
                </p>
                <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
                  <p>
                    <span className="font-medium">Current username:</span>{" "}
                    {account?.username || "Loading..."}
                  </p>
                  <p className="mt-1">
                    <span className="font-medium">Recovery email:</span>{" "}
                    {account?.email || "Loading..."}
                  </p>
                </div>
                <form
                  onSubmit={sendAccountCode}
                  className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
                >
                  <label className="text-sm font-medium sm:col-span-2">
                    New account email (leave unchanged to use the current recovery address)
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(event) => setNewEmail(event.target.value)}
                      className="mt-2 h-11 w-full rounded-lg border px-3"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Current password
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      className="mt-2 h-11 w-full rounded-lg border px-3"
                    />
                  </label>
                  <button
                    disabled={accountBusy || !account}
                    className="h-11 rounded-lg border border-emerald-700 px-4 text-sm font-semibold text-emerald-800 disabled:opacity-50"
                  >
                    {accountBusy ? "Please wait..." : "Send verification code"}
                  </button>
                </form>
                {codeSent ? (
                  <form
                    onSubmit={changeAdminAccount}
                    className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2"
                  >
                    <label className="text-sm font-medium">
                      Email verification code
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        pattern="[0-9]{6}"
                        required
                        value={emailCode}
                        onChange={(event) =>
                          setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        className="mt-2 h-11 w-full rounded-lg border px-3 tracking-[0.3em]"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      New username
                      <input
                        autoComplete="username"
                        minLength={3}
                        maxLength={32}
                        value={newUsername}
                        onChange={(event) => setNewUsername(event.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      New account email
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(event) => setNewEmail(event.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      New password (optional, min. 12 characters)
                      <input
                        type="password"
                        autoComplete="new-password"
                        minLength={12}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Confirm new password
                      <input
                        type="password"
                        autoComplete="new-password"
                        minLength={newPassword ? 12 : undefined}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border px-3"
                      />
                    </label>
                    <div className="sm:col-span-2">
                      <button
                        disabled={accountBusy}
                        type="submit"
                        className="h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {accountBusy ? "Updating..." : "Verify code & save account"}
                      </button>
                    </div>
                  </form>
                ) : null}
              </section>
            </div>
          ) : null}
        </main>
      </div>

      {
        // prettier-ignore
        bulkWattageOpen ? createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 z-0 bg-slate-950/45" />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-wattage-title"
            className="relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-white px-5 py-4">
              <div>
                <h2 id="bulk-wattage-title" className="font-semibold">
                  Bulk Wattage Rates
                </h2>
                <p className="text-sm text-slate-500">
                  Set a rate per watt for each product group.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkWattageOpen(false)}
                aria-label="Close bulk wattage rates"
                className="ml-auto grid h-9 w-9 place-items-center rounded-lg border"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5">
              <div className="flex h-10 items-center gap-2 rounded-lg border px-3">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={bulkWattageSearch}
                  onChange={(event) => setBulkWattageSearch(event.target.value)}
                  placeholder="Filter by brand, panel type, or wattage"
                  className="min-w-0 flex-1 text-sm outline-none"
                />
              </div>
              <section>
                <h3 className="mb-3 font-semibold">Product groups</h3>
                {filteredWattageGroups.length ? (
                  <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Brand</th>
                          <th className="px-4 py-3">Panel type</th>
                          <th className="px-4 py-3">Wattage</th>
                          <th className="px-4 py-3">Products</th>
                          <th className="px-4 py-3">Rate per Watt (PKR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredWattageGroups.map((group) => (
                          <tr key={group.key}>
                            <td className="px-4 py-3">{group.brand}</td>
                            <td className="px-4 py-3">{group.panelType}</td>
                            <td className="px-4 py-3">{group.watts} W</td>
                            <td className="px-4 py-3">{group.products.length}</td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={bulkRates[group.key] || ""}
                                onChange={(event) =>
                                  setBulkRates((current) => ({
                                    ...current,
                                    [group.key]: event.target.value,
                                  }))
                                }
                                aria-label={`Rate per watt for ${group.brand}, ${group.panelType}, ${group.watts} watts`}
                                className="h-9 w-36 rounded-lg border px-2"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed p-4 text-sm text-slate-500">
                    No matching product groups.
                  </p>
                )}
              </section>
              <section>
                <h3 className="mb-3 font-semibold">
                  Needs Wattage{" "}
                  <span className="text-sm font-normal text-slate-500">
                    ({filteredNeedsWattage.length})
                  </span>
                </h3>
                {filteredNeedsWattage.length ? (
                  <ul className="divide-y rounded-xl border">
                    {filteredNeedsWattage.map((product) => (
                      <li key={product.id} className="px-4 py-3">
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="text-xs text-slate-500">
                          {brands.find((brand) => brand.id === product.brandId)?.name ||
                            "Unbranded"}{" "}
                          ·{" "}
                          {getPanelType(
                            product,
                            categories.find((category) => category.id === product.categoryId)
                              ?.label || product.categoryId,
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-dashed p-4 text-sm text-slate-500">
                    No products need wattage detection.
                  </p>
                )}
              </section>
            </div>
            <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-white px-5 py-4">
              <button
                type="button"
                onClick={() => setBulkWattageOpen(false)}
                className="h-11 rounded-lg border px-4 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveBulkWattageRates}
                disabled={savingBulkRates}
                className="h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {savingBulkRates ? "Updating..." : "Update prices"}
              </button>
            </div>
          </section>
        </div>,
        document.body,
      ) : null
      }

      {
        // prettier-ignore
        editor ? createPortal(
        <>
          <div className="fixed inset-0 z-[119] bg-slate-950/45" />
          <form
            onSubmit={saveProduct}
            className="fixed inset-y-0 right-0 z-[120] h-dvh w-full max-w-2xl overflow-y-auto overscroll-contain bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex h-16 items-center border-b bg-white px-5">
              <div>
                <p className="text-xs text-slate-500">
                  {editor.id ? "Edit product" : "New product"}
                </p>
                <h2 className="font-semibold">{editor.name || "Untitled"}</h2>
              </div>
              <button
                type="button"
                onClick={closeProductEditor}
                className="ml-auto grid h-9 w-9 place-items-center rounded-lg border"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-7 p-5 sm:p-7">
              <section className="grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2 text-sm font-medium">
                  Product name
                  <input
                    required
                    value={editor.name || ""}
                    onChange={(event) => {
                      const name = event.target.value;
                      setEditor({ ...editor, name, alt: name });
                      if (!customWatts) setWatts(getProductWatts(name));
                    }}
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  />
                </label>
                <label className="text-sm font-medium">
                  Category
                  <select
                    required
                    value={editor.categoryId || ""}
                    onChange={(event) => setEditor({ ...editor, categoryId: event.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {categories
                      .filter(
                        (category) =>
                          category.status === "active" || category.id === editor.categoryId,
                      )
                      .map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="sm:col-span-2">
                  <label className="text-sm font-medium">
                    Product image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(event) => setSelectedImage(event.target.files?.[0] ?? null)}
                      className="mt-2 block w-full rounded-lg border px-3 py-2 text-sm"
                    />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose a JPG, PNG, WebP or AVIF image. Selecting a file replaces the current
                    image.
                  </p>
                  {imagePreview || editor.image ? (
                    <img
                      src={imagePreview || editor.image}
                      alt={editor.alt || editor.name || "Product image preview"}
                      className="mt-3 h-36 w-36 rounded-lg border bg-slate-50 object-contain p-2"
                    />
                    ) : null
                  }
                </div>
                <label className="text-sm font-medium">
                  Brand
                  <select
                    value={editor.brandId || ""}
                    onChange={(event) => {
                      const brandId = event.target.value;
                      if (brandId) {
                        setEditor({ ...editor, brandId });
                      } else {
                        const { brandId: _brandId, ...productWithoutBrand } = editor;
                        setEditor(productWithoutBrand);
                      }
                    }}
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  >
                    <option value="">No brand / other</option>
                    {brands
                      .filter((brand) => brand.status === "active")
                      .map((brand) => (
                        <option key={brand.id} value={brand.id}>
                          {brand.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Model number
                  <input
                    value={editor.model || ""}
                    onChange={(event) => setEditor({ ...editor, model: event.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  />
                </label>
                <label className="text-sm font-medium">
                  SKU
                  <input
                    value={editor.sku || ""}
                    onChange={(event) => setEditor({ ...editor, sku: event.target.value })}
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  />
                </label>
                <label className="sm:col-span-2 text-sm font-medium">
                  Short description
                  <textarea
                    rows={3}
                    value={editor.summary || ""}
                    onChange={(event) => setEditor({ ...editor, summary: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border px-3 py-2"
                  />
                </label>
                <label className="sm:col-span-2 text-sm font-medium">
                  Product description
                  <textarea
                    rows={4}
                    value={editor.description || ""}
                    onChange={(event) => setEditor({ ...editor, description: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border px-3 py-2"
                  />
                </label>
              </section>
              <section className="grid gap-4 border-t pt-6 sm:grid-cols-3">
                <h3 className="sm:col-span-3 font-semibold">Pricing & inventory</h3>
                {!editor.hasVariants ? (
                  <>
                    <fieldset className="sm:col-span-3">
                      <legend className="text-sm font-medium">Pricing method</legend>
                      <div className="mt-2 flex flex-wrap gap-4">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name="pricingMode"
                            checked={pricingMode === "manual"}
                            onChange={() => setPricingMode("manual")}
                          />
                          Manual Price
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name="pricingMode"
                            checked={pricingMode === "perWatt"}
                            onChange={() => setPricingMode("perWatt")}
                          />
                          Per Watt Pricing
                        </label>
                      </div>
                    </fieldset>
                    {pricingMode === "manual" ? (
                      <label className="text-sm font-medium">
                        Regular price
                        <input
                          type="number"
                          value={editor.price ?? ""}
                          onChange={(event) => {
                            if (event.target.value === "") {
                              const { price: _price, ...productWithoutPrice } = editor;
                              setEditor(productWithoutPrice);
                            } else {
                              setEditor({ ...editor, price: Number(event.target.value) });
                            }
                          }}
                          className="mt-2 h-11 w-full rounded-lg border px-3"
                        />
                      </label>
                    ) : (
                      <>
                        <label className="text-sm font-medium">
                          Watts
                          <input
                            type="number"
                            min="1"
                            step="any"
                            required
                            value={watts}
                            onChange={(event) => {
                              setWatts(event.target.value);
                              setCustomWatts(true);
                            }}
                            className="mt-2 h-11 w-full rounded-lg border px-3"
                          />
                        </label>
                        <label className="text-sm font-medium">
                          Rate per watt (PKR)
                          <input
                            type="number"
                            min="0"
                            step="any"
                            required
                            value={ratePerWatt}
                            onChange={(event) => setRatePerWatt(event.target.value)}
                            className="mt-2 h-11 w-full rounded-lg border px-3"
                          />
                        </label>
                        <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setWatts(getProductWatts(editor.name || ""));
                              setCustomWatts(false);
                            }}
                            className="rounded-lg border px-3 py-2 text-sm font-medium"
                          >
                            Reset watts to auto-detected
                          </button>
                          <p className="text-sm text-slate-600">
                            Calculated price: PKR{" "}
                            {watts &&
                            ratePerWatt &&
                            Number.isFinite(Number(watts) * Number(ratePerWatt))
                              ? Math.round(Number(watts) * Number(ratePerWatt)).toLocaleString(
                                  "en-PK",
                                )
                              : "—"}
                          </p>
                        </div>
                      </>
                    )}
                  </>
                ) : null}
                {!editor.hasVariants ? (
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={editor.isDeal ?? false}
                      onChange={(event) =>
                        setEditor({
                          ...editor,
                          isDeal: event.target.checked,
                          dealBadge: editor.dealBadge?.trim() || "DEAL",
                        })
                      }
                    />
                    On Deal
                  </label>
                ) : null}
                {!editor.hasVariants ? (
                  <label className="text-sm font-medium">
                    Deal / discounted price (PKR)
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      required={Boolean(editor.isDeal)}
                      value={editor.dealPrice ?? ""}
                      onChange={(event) => {
                        if (event.target.value === "") {
                          const { dealPrice: _dealPrice, ...productWithoutDealPrice } = editor;
                          setEditor(productWithoutDealPrice);
                        } else {
                          setEditor({ ...editor, dealPrice: Number(event.target.value) });
                        }
                      }}
                      className="mt-2 h-11 w-full rounded-lg border px-3"
                    />
                  </label>
                ) : null}
                <label className="text-sm font-medium">
                  Deal badge / tag
                  <input
                    value={editor.dealBadge || "DEAL"}
                    onChange={(event) => setEditor({ ...editor, dealBadge: event.target.value })}
                    placeholder="DEAL"
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  />
                </label>
                {!editor.hasVariants ? (
                  <div className="sm:col-span-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm">
                    {getDealPricing(editor) ? (
                      <p className="font-semibold text-emerald-900">
                        {getDealPricing(editor)?.discountPercentage}% discount · Save PKR{" "}
                        {getDealPricing(editor)?.savings.toLocaleString("en-PK")}
                      </p>
                    ) : editor.isDeal ? (
                      <p className="font-medium text-rose-700">
                        Enter a deal price lower than the regular price to activate the offer.
                      </p>
                    ) : (
                      <p className="text-slate-600">
                        Turn on the deal to publish discounted pricing for this product.
                      </p>
                    )}
                  </div>
                ) : null}
                {!editor.hasVariants ? (
                  <label className="text-sm font-medium">
                    Stock quantity
                    <input
                      type="number"
                      value={editor.stock ?? 0}
                      onChange={(event) =>
                        setEditor({ ...editor, stock: Number(event.target.value) })
                      }
                      className="mt-2 h-11 w-full rounded-lg border px-3"
                    />
                  </label>
                ) : null}
                {editor.hasVariants ? (
                  <div className="sm:col-span-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950">
                    <span className="font-semibold">Starting price:</span> PKR{" "}
                    {(
                      editor.variants?.find((variant) => variant.stock > 0) ?? editor.variants?.[0]
                    )?.price?.toLocaleString("en-PK") ?? "—"}
                    <span className="mx-3 text-emerald-700/40">|</span>
                    <span className="font-semibold">Total variant stock:</span>{" "}
                    {(editor.variants ?? []).reduce(
                      (total, variant) => total + Math.max(0, Number(variant.stock) || 0),
                      0,
                    )}
                  </div>
                ) : null}
                <label className="text-sm font-medium">
                  Low-stock alert
                  <input
                    type="number"
                    value={editor.lowStock ?? 5}
                    onChange={(event) =>
                      setEditor({ ...editor, lowStock: Number(event.target.value) })
                    }
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editor.contactForPrice || false}
                    onChange={(event) =>
                      setEditor({ ...editor, contactForPrice: event.target.checked })
                    }
                  />
                  Contact for price
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editor.showPrice ?? true}
                    onChange={(event) => setEditor({ ...editor, showPrice: event.target.checked })}
                  />
                  Show price
                </label>
              </section>
              <section className="space-y-5 border-t pt-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">Product Options & Variants</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Configure any option labels and the price, model and stock for each variant.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={editor.hasVariants ?? false}
                      onChange={(event) =>
                        setEditor({ ...editor, hasVariants: event.target.checked })
                      }
                    />
                    Enable custom options / variants
                  </label>
                </div>
                {editor.hasVariants ? (
                  <>
                    <div className="space-y-4">
                      {(editor.optionGroups ?? []).map((group, groupIndex) => (
                        <div key={`${groupIndex}-${group.name}`} className="rounded-xl border p-4">
                          <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
                            <label className="text-xs font-semibold text-slate-600">
                              Option name
                              <input
                                value={group.name}
                                onChange={(event) => {
                                  const optionGroups = [...(editor.optionGroups ?? [])];
                                  const oldName = optionGroups[groupIndex]?.name;
                                  optionGroups[groupIndex] = { ...group, name: event.target.value };
                                  const variants = (editor.variants ?? []).map((variant) => {
                                    const options = { ...variant.options };
                                    if (oldName && oldName !== event.target.value) {
                                      options[event.target.value] = options[oldName] ?? "";
                                      delete options[oldName];
                                    }
                                    return { ...variant, options };
                                  });
                                  setEditor({ ...editor, optionGroups, variants });
                                }}
                                placeholder="e.g. Wattage"
                                className="mt-1.5 h-10 w-full rounded-lg border px-3 text-sm"
                              />
                            </label>
                            <label className="text-xs font-semibold text-slate-600">
                              Display style
                              <select
                                value={group.type}
                                onChange={(event) => {
                                  const optionGroups = [...(editor.optionGroups ?? [])];
                                  optionGroups[groupIndex] = {
                                    ...group,
                                    type: event.target.value === "color" ? "color" : "button",
                                  };
                                  setEditor({ ...editor, optionGroups });
                                }}
                                className="mt-1.5 h-10 w-full rounded-lg border px-3 text-sm"
                              >
                                <option value="button">Text Pill Button</option>
                                <option value="color">Color Swatch</option>
                              </select>
                            </label>
                            <div className="flex items-end gap-1">
                              <button
                                type="button"
                                aria-label="Move option group up"
                                disabled={groupIndex === 0}
                                onClick={() => {
                                  const optionGroups = [...(editor.optionGroups ?? [])];
                                  const movingGroup = optionGroups[groupIndex]!;
                                  const previousGroup = optionGroups[groupIndex - 1]!;
                                  optionGroups[groupIndex - 1] = movingGroup;
                                  optionGroups[groupIndex] = previousGroup;
                                  setEditor({ ...editor, optionGroups });
                                }}
                                className="grid h-10 w-10 place-items-center rounded-lg border disabled:opacity-40"
                              >
                                <ChevronUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move option group down"
                                disabled={groupIndex === (editor.optionGroups?.length ?? 0) - 1}
                                onClick={() => {
                                  const optionGroups = [...(editor.optionGroups ?? [])];
                                  const movingGroup = optionGroups[groupIndex]!;
                                  const nextGroup = optionGroups[groupIndex + 1]!;
                                  optionGroups[groupIndex] = nextGroup;
                                  optionGroups[groupIndex + 1] = movingGroup;
                                  setEditor({ ...editor, optionGroups });
                                }}
                                className="grid h-10 w-10 place-items-center rounded-lg border disabled:opacity-40"
                              >
                                <ChevronDown className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete option group"
                                onClick={() => {
                                  const optionGroups = (editor.optionGroups ?? []).filter(
                                    (_, index) => index !== groupIndex,
                                  );
                                  const variants = (editor.variants ?? []).map((variant) => {
                                    const options = { ...variant.options };
                                    delete options[group.name];
                                    return { ...variant, options };
                                  });
                                  setEditor({ ...editor, optionGroups, variants });
                                }}
                                className="grid h-10 w-10 place-items-center rounded-lg border border-rose-200 text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <div className="mt-4 space-y-2">
                            {group.values.map((value, valueIndex) => (
                              <div key={valueIndex} className="flex items-center gap-2">
                                <input
                                  value={value}
                                  onChange={(event) => {
                                    const optionGroups = [...(editor.optionGroups ?? [])];
                                    const values = [...group.values];
                                    const oldValue = values[valueIndex];
                                    values[valueIndex] = event.target.value;
                                    optionGroups[groupIndex] = { ...group, values };
                                    const variants = (editor.variants ?? []).map((variant) => ({
                                      ...variant,
                                      options: {
                                        ...variant.options,
                                        ...(variant.options[group.name] === oldValue
                                          ? { [group.name]: event.target.value }
                                          : {}),
                                      },
                                    }));
                                    setEditor({ ...editor, optionGroups, variants });
                                  }}
                                  placeholder="Option value"
                                  className="h-10 flex-1 rounded-lg border px-3 text-sm"
                                />
                                <button
                                  type="button"
                                  aria-label="Move option value up"
                                  disabled={valueIndex === 0}
                                  onClick={() => {
                                    const values = [...group.values];
                                    [values[valueIndex - 1], values[valueIndex]] = [
                                      values[valueIndex]!,
                                      values[valueIndex - 1]!,
                                    ];
                                    const optionGroups = [...(editor.optionGroups ?? [])];
                                    optionGroups[groupIndex] = { ...group, values };
                                    setEditor({ ...editor, optionGroups });
                                  }}
                                  className="grid h-10 w-9 place-items-center rounded-lg border disabled:opacity-40"
                                >
                                  <ChevronUp className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Move option value down"
                                  disabled={valueIndex === group.values.length - 1}
                                  onClick={() => {
                                    const values = [...group.values];
                                    [values[valueIndex], values[valueIndex + 1]] = [
                                      values[valueIndex + 1]!,
                                      values[valueIndex]!,
                                    ];
                                    const optionGroups = [...(editor.optionGroups ?? [])];
                                    optionGroups[groupIndex] = { ...group, values };
                                    setEditor({ ...editor, optionGroups });
                                  }}
                                  className="grid h-10 w-9 place-items-center rounded-lg border disabled:opacity-40"
                                >
                                  <ChevronDown className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete option value"
                                  onClick={() => {
                                    const optionGroups = [...(editor.optionGroups ?? [])];
                                    optionGroups[groupIndex] = {
                                      ...group,
                                      values: group.values.filter(
                                        (_, index) => index !== valueIndex,
                                      ),
                                    };
                                    const variants = (editor.variants ?? []).filter(
                                      (variant) =>
                                        variant.options[group.name] !== group.values[valueIndex],
                                    );
                                    setEditor({ ...editor, optionGroups, variants });
                                  }}
                                  className="grid h-10 w-10 place-items-center rounded-lg border border-rose-200 text-rose-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const optionGroups = [...(editor.optionGroups ?? [])];
                                optionGroups[groupIndex] = {
                                  ...group,
                                  values: [...group.values, ""],
                                };
                                setEditor({ ...editor, optionGroups });
                              }}
                              className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-emerald-800"
                            >
                              <Plus className="h-4 w-4" /> Add Option Value
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">Quick add:</span>
                      {quickOptionNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() =>
                            setEditor({
                              ...editor,
                              hasVariants: true,
                              optionGroups: [
                                ...(editor.optionGroups ?? []),
                                { name, type: name === "Color" ? "color" : "button", values: [] },
                              ],
                            })
                          }
                          className="rounded-full border px-3 py-1 text-xs font-medium hover:border-emerald-700 hover:text-emerald-800"
                        >
                          {name}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setEditor({
                            ...editor,
                            hasVariants: true,
                            optionGroups: [
                              ...(editor.optionGroups ?? []),
                              { name: "", type: "button", values: [] },
                            ],
                          })
                        }
                        className="inline-flex min-h-8 items-center gap-1 rounded-full bg-emerald-700 px-3 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Another Option Group
                      </button>
                    </div>
                    <div className="rounded-xl border border-dashed p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-semibold">Variant rows</h4>
                          <p className="mt-1 text-xs text-slate-500">
                            Regenerate after changing option values to sync every combination.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const groups = (editor.optionGroups ?? [])
                              .map((group) => ({
                                ...group,
                                name: group.name.trim(),
                                values: group.values.map((value) => value.trim()).filter(Boolean),
                              }))
                              .filter((group) => group.name && group.values.length);
                            if (!groups.length) {
                              toast.error("Add an option name and at least one value first.");
                              return;
                            }
                            const combinations = getVariantCombinations(groups);
                            const oldVariants = editor.variants ?? [];
                            const variants = combinations.map((options, index) => {
                              const previous = oldVariants.find((variant) =>
                                groups.every(
                                  (group) => variant.options[group.name] === options[group.name],
                                ),
                              );
                              return (
                                previous ?? {
                                  id:
                                    globalThis.crypto?.randomUUID?.() ??
                                    `variant-${Date.now()}-${index}`,
                                  options,
                                  price: Number(editor.price) || 0,
                                  stock: 0,
                                }
                              );
                            });
                            setEditor({
                              ...editor,
                              hasVariants: true,
                              optionGroups: groups,
                              variants,
                            });
                          }}
                          className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white"
                        >
                          Generate / sync variants
                        </button>
                      </div>
                      <div className="mt-4 space-y-3">
                        {(editor.variants ?? []).map((variant, variantIndex) => (
                          <div key={variant.id} className="rounded-lg border bg-slate-50 p-3">
                            <p className="mb-3 text-xs font-semibold text-slate-700">
                              {Object.values(variant.options).join(" / ") ||
                                `Variant ${variantIndex + 1}`}
                            </p>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="text-xs font-medium">
                                Variant label (optional)
                                <input
                                  value={variant.label ?? ""}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    const next = { ...variant };
                                    if (event.target.value) next.label = event.target.value;
                                    else delete next.label;
                                    variants[variantIndex] = next;
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                SKU
                                <input
                                  value={variant.sku ?? ""}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    variants[variantIndex] = {
                                      ...variant,
                                      sku: event.target.value,
                                    };
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                Model
                                <input
                                  value={variant.model ?? ""}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    variants[variantIndex] = {
                                      ...variant,
                                      model: event.target.value,
                                    };
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium sm:col-span-2">
                                Variant description (optional)
                                <textarea
                                  rows={3}
                                  value={variant.description ?? ""}
                                  placeholder="Leave blank to use the main product description."
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    const next = { ...variant };
                                    if (event.target.value.trim()) {
                                      next.description = event.target.value;
                                    } else {
                                      delete next.description;
                                    }
                                    variants[variantIndex] = next;
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-auto w-full rounded-lg border bg-white px-2.5 py-2 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                Price (PKR)
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={variant.price}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    variants[variantIndex] = {
                                      ...variant,
                                      price: Number(event.target.value),
                                    };
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                Deal Price (optional, PKR)
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={variant.dealPrice ?? ""}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    const next = { ...variant };
                                    if (event.target.value === "") delete next.dealPrice;
                                    else next.dealPrice = Number(event.target.value);
                                    variants[variantIndex] = next;
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              <label className="text-xs font-medium">
                                Stock
                                <input
                                  type="number"
                                  min="0"
                                  value={variant.stock}
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    variants[variantIndex] = {
                                      ...variant,
                                      stock: Number(event.target.value),
                                    };
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-sm"
                                />
                              </label>
                              {(editor.optionGroups ?? []).some(
                                (group) => group.type === "color",
                              ) ? (
                                <label className="text-xs font-medium">
                                  Color swatch
                                  <input
                                    type="color"
                                    value={variant.colorHex ?? "#16a34a"}
                                    onChange={(event) => {
                                      const variants = [...(editor.variants ?? [])];
                                      variants[variantIndex] = {
                                        ...variant,
                                        colorHex: event.target.value,
                                      };
                                      setEditor({ ...editor, variants });
                                    }}
                                    className="mt-1 block h-9 w-full rounded-lg border bg-white p-1"
                                  />
                                </label>
                              ) : null}
                              <label className="text-xs font-medium sm:col-span-2">
                                Variant specifications (optional)
                                <textarea
                                  rows={4}
                                  value={(variant.specifications ?? []).join("\n")}
                                  placeholder="Leave blank to use the main product specifications; one per line."
                                  onChange={(event) => {
                                    const variants = [...(editor.variants ?? [])];
                                    const specifications = event.target.value
                                      .split("\n")
                                      .map((line) => line.trim())
                                      .filter(Boolean);
                                    const next = { ...variant };
                                    if (specifications.length) next.specifications = specifications;
                                    else delete next.specifications;
                                    variants[variantIndex] = next;
                                    setEditor({ ...editor, variants });
                                  }}
                                  className="mt-1 h-auto w-full rounded-lg border bg-white px-2.5 py-2 text-sm"
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
              </section>
              <section className="border-t pt-6">
                <h3 className="font-semibold">Specifications</h3>
                <p className="mt-1 text-xs text-slate-500">One specification per line.</p>
                <textarea
                  rows={7}
                  value={(editor.specs || []).join("\n")}
                  onChange={(event) =>
                    setEditor({
                      ...editor,
                      specs: event.target.value
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-3 w-full rounded-lg border px-3 py-2 text-sm"
                />
              </section>
              <section className="grid gap-4 border-t pt-6 sm:grid-cols-2">
                <h3 className="sm:col-span-2 font-semibold">Publishing</h3>
                <label className="text-sm font-medium">
                  Status
                  <select
                    value={editor.status || "draft"}
                    onChange={(event) =>
                      setEditor({ ...editor, status: event.target.value as Product["status"] })
                    }
                    className="mt-2 h-11 w-full rounded-lg border px-3"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </label>
                <label className="flex h-11 items-center gap-2 self-end text-sm">
                  <input
                    type="checkbox"
                    checked={editor.featured || false}
                    onChange={(event) => setEditor({ ...editor, featured: event.target.checked })}
                  />
                  Featured on homepage
                </label>
              </section>
              {editor.id ? (
                <button
                  type="button"
                  onClick={() => deleteProduct(editor.id!)}
                  className="h-11 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-600"
                >
                  Delete product
                </button>
              ) : null}
            </div>
            <div className="sticky bottom-0 flex h-20 items-center justify-end gap-3 border-t bg-white px-5">
              <button
                type="button"
                onClick={closeProductEditor}
                className="h-11 rounded-lg border px-4 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProduct ? "Saving..." : "Save product"}
              </button>
            </div>
          </form>
        </>,
        document.body,
      ) : null
      }
    </div>
  );
}
