import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { productRecords, brands, productCategories } from "@/data/catalog";
import { getDealPricing } from "@/data/deals";
import type { ProductOptionGroup, ProductVariant } from "@/data/product-variants";

export type AdminProduct = {
  id: string;
  name: string;
  nameAr?: string;
  categoryId: string;
  brandId?: string;
  model?: string;
  sku?: string;
  subcategory?: string;
  summary: string;
  description?: string;
  descriptionAr?: string;
  specs: string[];
  specifications: Record<string, string>;
  price?: number;
  isDeal?: boolean;
  dealPrice?: number;
  dealBadge?: string;
  salePrice?: number;
  wholesalePrice?: number;
  priceUnit?: string;
  currency: string;
  contactForPrice: boolean;
  showPrice: boolean;
  status: "published" | "draft";
  featured: boolean;
  stock: number;
  inStock?: boolean;
  availability?: string;
  hasVariants?: boolean;
  optionGroups?: ProductOptionGroup[];
  variants?: ProductVariant[];
  lowStock: number;
  image: string;
  gallery: string[];
  alt: string;
  tags: string[];
  slug: string;
  seoTitle?: string;
  metaDescription?: string;
};

type Store = {
  moraCatalogVersion: number;
  products: AdminProduct[];
  brands: {
    id: string;
    name: string;
    status: "active" | "draft";
    logo?: string;
    website?: string;
  }[];
  categories: {
    id: string;
    label: string;
    slug?: string;
    status: "active" | "draft" | "published";
  }[];
  activity: { id: string; actor: string; action: string; createdAt: string }[];
  settings: {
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
};

const DATA_DIR = join(process.cwd(), ".data");
const STORE_FILE = join(DATA_DIR, "reinvent-admin.json");
const DB_KEY = "reinvent-admin";

const sql = process.env["DATABASE_URL"] ? neon(process.env["DATABASE_URL"]) : null;
let tableReady: Promise<unknown> | null = null;

function ensureTable() {
  if (!sql) return Promise.resolve();
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS app_store (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  return tableReady;
}

async function dbRead(): Promise<Partial<Store> | null> {
  if (!sql) return null;
  await ensureTable();
  const rows = await sql`SELECT value FROM app_store WHERE key = ${DB_KEY}`;
  return rows[0] ? (rows[0]["value"] as Partial<Store>) : null;
}

async function dbWrite(store: Store) {
  if (!sql) return;
  await ensureTable();
  await sql`INSERT INTO app_store (key, value, updated_at)
    VALUES (${DB_KEY}, ${JSON.stringify(store)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}
const MORA_CATALOG_VERSION = 1;

export class ProductValidationError extends Error {}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function recordOf(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function parseStoredNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string" || !value.trim()) return undefined;
  const parsed = Number(value.replace(/[^\d.+-]/g, ""));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function storedBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || String(value).toLowerCase() === "true") return true;
  if (value === 0 || value === "0" || String(value).toLowerCase() === "false") return false;
  return undefined;
}

function normalizeCategoryId(value: unknown) {
  const category = recordOf(value);
  const raw =
    typeof value === "string" ? value : (category["id"] ?? category["slug"] ?? category["name"]);
  const normalized = slugify(String(raw ?? "solar-panels"));
  if (["vfd", "variable-frequency-drive", "variable-frequency-drives"].includes(normalized)) {
    return "vfds";
  }
  if (["solar-panel", "solarpanels"].includes(normalized)) return "solar-panels";
  if (["breaker", "circuit-breakers", "circuit-breaker"].includes(normalized)) return "breakers";
  if (["protection", "electrical-protection"].includes(normalized)) return "breakers";
  return normalized || "solar-panels";
}

function normalizeTextList(value: unknown): string[] | undefined {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\r?\n/)
      : undefined;
  return values?.map((item) => String(item ?? "").trim()).filter(Boolean);
}

function normalizeOptionGroups(value: unknown): ProductOptionGroup[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const group = recordOf(entry);
    const name = String(group["name"] ?? "").trim();
    if (!name) return [];
    const values = Array.isArray(group["values"])
      ? group["values"].map((item) => String(item ?? "").trim()).filter(Boolean)
      : [];
    return [
      {
        name,
        type: group["type"] === "color" ? ("color" as const) : ("button" as const),
        values: [...new Set(values)],
      },
    ];
  });
}

function normalizeVariants(value: unknown): ProductVariant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    const variant = recordOf(entry);
    const price = parseStoredNumber(variant["price"]);
    if (price === undefined) return [];
    const options = Object.fromEntries(
      Object.entries(recordOf(variant["options"])).map(([key, optionValue]) => [
        key,
        String(optionValue ?? "").trim(),
      ]),
    );
    const dealPrice = parseStoredNumber(variant["dealPrice"]);
    const stock = parseStoredNumber(variant["stock"]) ?? 0;
    const description = String(variant["description"] ?? "").trim();
    const specifications = normalizeTextList(variant["specifications"] ?? variant["specs"]);
    return [
      {
        id: String(variant["id"] ?? `variant-${index + 1}`),
        options,
        ...(variant["label"] ? { label: String(variant["label"]) } : {}),
        ...(variant["sku"] ? { sku: String(variant["sku"]) } : {}),
        ...(variant["model"] ? { model: String(variant["model"]) } : {}),
        ...(description ? { description } : {}),
        ...(specifications?.length ? { specifications } : {}),
        price,
        ...(dealPrice !== undefined ? { dealPrice } : {}),
        stock,
        ...(variant["colorHex"] ? { colorHex: String(variant["colorHex"]) } : {}),
      },
    ];
  });
}

function normalizeAdminProduct(value: unknown): AdminProduct {
  const raw = recordOf(value);
  const variants = normalizeVariants(raw["variants"]);
  const hasVariants = storedBoolean(raw["hasVariants"] ?? raw["has_variants"]) === true;
  const defaultVariant = hasVariants
    ? (variants.find((variant) => variant.stock > 0) ?? variants[0])
    : undefined;
  const variantStock = hasVariants
    ? variants.reduce((total, variant) => total + Math.max(0, variant.stock), 0)
    : undefined;
  const storedStock = parseStoredNumber(raw["stock"] ?? raw["quantity"]);
  const rawInStock = storedBoolean(raw["inStock"] ?? raw["in_stock"]);
  const stock = variantStock ?? storedStock ?? (rawInStock === true ? 1 : 0);
  const normalizedStock = !hasVariants && rawInStock === false ? 0 : stock;
  const legacyPublished =
    storedBoolean(raw["isPublished"]) === true ||
    storedBoolean(raw["is_published"]) === true ||
    storedBoolean(raw["published"]) === true ||
    storedBoolean(raw["isLive"]) === true ||
    storedBoolean(raw["is_live"]) === true ||
    Boolean(raw["publishedAt"] ?? raw["published_at"]);
  const legacyUnpublished =
    storedBoolean(raw["isPublished"]) === false ||
    storedBoolean(raw["is_published"]) === false ||
    storedBoolean(raw["published"]) === false ||
    storedBoolean(raw["isLive"]) === false ||
    storedBoolean(raw["is_live"]) === false;
  const rawStatus = String(
    raw["status"] ?? raw["publicationStatus"] ?? raw["publication_status"] ?? "",
  )
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
  const status: AdminProduct["status"] =
    [
      "draft",
      "unpublished",
      "private",
      "inactive",
      "archived",
      "unavailable",
      "outofstock",
    ].includes(rawStatus) || legacyUnpublished
      ? "draft"
      : ["published", "active", "live", "public"].includes(rawStatus) ||
          legacyPublished ||
          normalizedStock > 0
        ? "published"
        : "draft";
  const price = defaultVariant?.price ?? parseStoredNumber(raw["price"]);
  const dealPrice = defaultVariant ? defaultVariant.dealPrice : parseStoredNumber(raw["dealPrice"]);
  const salePrice = parseStoredNumber(raw["salePrice"]);
  const wholesalePrice = parseStoredNumber(raw["wholesalePrice"]);
  const isDeal =
    defaultVariant !== undefined
      ? dealPrice !== undefined && price !== undefined && dealPrice > 0 && dealPrice < price
      : storedBoolean(raw["isDeal"]) === true;
  const specs = Array.isArray(raw["specs"])
    ? raw["specs"].map((spec) => String(spec ?? "")).filter(Boolean)
    : [];
  const gallery = Array.isArray(raw["gallery"])
    ? raw["gallery"].map((image) => String(image ?? "")).filter(Boolean)
    : [];

  return {
    id: String(raw["id"] ?? randomUUID()),
    name: String(raw["name"] ?? raw["title"] ?? "Untitled product").trim(),
    ...(raw["nameAr"] ? { nameAr: String(raw["nameAr"]) } : {}),
    categoryId: normalizeCategoryId(
      raw["categoryId"] ||
        raw["category_id"] ||
        raw["categorySlug"] ||
        raw["category_slug"] ||
        raw["category"],
    ),
    ...(raw["brandId"] ? { brandId: String(raw["brandId"]).trim().toLowerCase() } : {}),
    ...(defaultVariant?.model || raw["model"]
      ? { model: String(defaultVariant?.model ?? raw["model"]) }
      : {}),
    ...(defaultVariant?.sku || raw["sku"]
      ? { sku: String(defaultVariant?.sku ?? raw["sku"]) }
      : {}),
    ...(raw["subcategory"] ? { subcategory: String(raw["subcategory"]) } : {}),
    summary: String(raw["summary"] ?? raw["description"] ?? ""),
    ...(raw["description"] ? { description: String(raw["description"]) } : {}),
    ...(raw["descriptionAr"] ? { descriptionAr: String(raw["descriptionAr"]) } : {}),
    specs,
    specifications: recordOf(raw["specifications"]) as Record<string, string>,
    ...(price !== undefined ? { price } : {}),
    isDeal,
    ...(dealPrice !== undefined ? { dealPrice } : {}),
    ...(raw["dealBadge"] ? { dealBadge: String(raw["dealBadge"]) } : {}),
    ...(salePrice !== undefined ? { salePrice } : {}),
    ...(wholesalePrice !== undefined ? { wholesalePrice } : {}),
    ...(raw["priceUnit"] ? { priceUnit: String(raw["priceUnit"]) } : {}),
    currency: String(raw["currency"] ?? "PKR").toUpperCase(),
    contactForPrice: raw["contactForPrice"] === true,
    showPrice: raw["showPrice"] !== false,
    status,
    featured: raw["featured"] === true,
    stock: normalizedStock,
    inStock: normalizedStock > 0,
    ...(raw["availability"] ? { availability: String(raw["availability"]) } : {}),
    ...(raw["hasVariants"] !== undefined ? { hasVariants } : {}),
    ...(Array.isArray(raw["optionGroups"])
      ? { optionGroups: normalizeOptionGroups(raw["optionGroups"]) }
      : {}),
    ...(Array.isArray(raw["variants"]) ? { variants } : {}),
    lowStock: parseStoredNumber(raw["lowStock"]) ?? 5,
    image: String(raw["image"] ?? ""),
    gallery,
    alt: String(raw["alt"] ?? raw["name"] ?? "Reinvent Energies product"),
    tags: Array.isArray(raw["tags"]) ? raw["tags"].map(String) : [],
    slug: slugify(String(raw["slug"] ?? raw["name"] ?? raw["id"] ?? "product")),
    ...(raw["seoTitle"] ? { seoTitle: String(raw["seoTitle"]) } : {}),
    ...(raw["metaDescription"] ? { metaDescription: String(raw["metaDescription"]) } : {}),
  };
}

function seedProduct(product: (typeof productRecords)[number], index: number): AdminProduct {
  return {
    id: product.id,
    name: product.name,
    categoryId: product.categoryId,
    ...(product.brandId !== undefined ? { brandId: product.brandId } : {}),
    ...(product.model !== undefined ? { model: product.model } : {}),
    ...(product.sku !== undefined ? { sku: product.sku } : {}),
    ...(product.subcategory !== undefined ? { subcategory: product.subcategory } : {}),
    summary: product.summary,
    specs: product.specs,
    specifications: {},
    ...(product.price !== undefined ? { price: product.price } : {}),
    isDeal: false,
    dealBadge: "DEAL",
    ...(product.priceUnit !== undefined ? { priceUnit: product.priceUnit } : {}),
    currency: "PKR",
    contactForPrice: product.price === undefined,
    showPrice: product.price !== undefined,
    status: "published",
    featured: index < 6,
    stock: product.price === undefined ? 0 : 25,
    lowStock: 5,
    image: "",
    gallery: [],
    alt: product.name,
    tags: [],
    slug: slugify(product.name),
  };
}

function seedStore(): Store {
  mkdirSync(DATA_DIR, { recursive: true });
  const store: Store = {
    moraCatalogVersion: MORA_CATALOG_VERSION,
    products: productRecords.map(seedProduct),
    brands: brands.map((brand) => ({ ...brand, status: "active" as const })),
    categories: productCategories.map((category) => ({
      id: category.id,
      label: category.label,
      status: "active",
    })),
    activity: [],
    settings: {
      companyName: "REINVENT ENERGIES",
      tagline: "Empowering Your Energy Choices",
      phone: "+92-55-3419847",
      additionalPhone: "+92 322 5478991",
      whatsapp: "+923225478991",
      email: "info@reinventenergies.com",
      address: "8 Sutlej Commercial, DC Colony, Gujranwala, Pakistan",
      headOfficeAddress:
        "Plaza #30, Rachna Villas Block, Commercial Zone 1, DHA Gujranwala, Pakistan",
      logo: "/src/assets/logo.jpg",
      currency: "PKR",
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      seoTitle: "Reinvent Energies | Premium Solar Solutions in Pakistan",
      seoDescription:
        "Professional solar panel installation, inverter solutions and energy consultation in Pakistan.",
    },
  };
  writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
  return store;
}

function normalizeStore(store: Partial<Store>): Store {
  const defaults = {
    products: productRecords.map((product, index) => seedProduct(product, index)),
    brands: brands.map((brand) => ({ ...brand, status: "active" as const })),
    categories: productCategories.map((category) => ({
      id: category.id,
      label: category.label,
      status: "active" as const,
    })),
    activity: [] as Store["activity"],
    settings: {
      companyName: "REINVENT ENERGIES",
      tagline: "Empowering Your Energy Choices",
      phone: "+92-55-3419847",
      additionalPhone: "+92 322 5478991",
      whatsapp: "+923225478991",
      email: "info@reinventenergies.com",
      address: "8 Sutlej Commercial, DC Colony, Gujranwala, Pakistan",
      headOfficeAddress:
        "Plaza #30, Rachna Villas Block, Commercial Zone 1, DHA Gujranwala, Pakistan",
      logo: "/src/assets/logo.jpg",
      currency: "PKR",
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      seoTitle: "Reinvent Energies | Premium Solar Solutions in Pakistan",
      seoDescription:
        "Professional solar panel installation, inverter solutions and energy consultation in Pakistan.",
    },
  };
  const existingProducts = (store.products ?? defaults.products).map(normalizeAdminProduct);
  const products =
    (store.moraCatalogVersion ?? 0) < MORA_CATALOG_VERSION
      ? [
          ...existingProducts,
          ...defaults.products.filter(
            (product) =>
              product.brandId === "mora" &&
              !existingProducts.some((existing) => existing.id === product.id),
          ),
        ]
      : existingProducts;
  return {
    ...defaults,
    ...store,
    moraCatalogVersion: MORA_CATALOG_VERSION,
    products: products.map(normalizeAdminProduct),
    brands: store.brands ?? defaults.brands,
    categories: store.categories ?? defaults.categories,
    activity: store.activity ?? defaults.activity,
    settings: { ...defaults.settings, ...(store.settings ?? {}) },
  };
}

export async function readStore(): Promise<Store> {
  if (sql) {
    try {
      const stored = await dbRead();
      if (stored) return normalizeStore(stored);
      // First run: save the default data into Neon
      const seeded = normalizeStore({});
      await dbWrite(seeded);
      return seeded;
    } catch (error) {
      console.error("Unable to read admin store from Neon.", error);
      return normalizeStore({});
    }
  }

  // Local development (no DATABASE_URL): use the .data JSON file
  try {
    return normalizeStore(JSON.parse(readFileSync(STORE_FILE, "utf8")) as Partial<Store>);
  } catch {
    return seedStore();
  }
}

export async function writeStore(store: Store) {
  if (sql) {
    await dbWrite(store);
    return;
  }
  mkdirSync(dirname(STORE_FILE), { recursive: true });
  writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function normalizeAndPersistStore() {
  if (sql) {
    const stored = await dbRead();
    const normalized = normalizeStore(stored ?? {});
    await dbWrite(normalized);
    return normalized;
  }
  const normalized = await readStore();
  await writeStore(normalized);
  return normalized;
}

export async function saveProduct(input: Partial<AdminProduct>, existingId?: string) {
  const store = await readStore();
  const id = existingId ?? randomUUID();
  const previous = store.products.find((product) => product.id === id);
  const now = new Date();
  const product = normalizeAdminProduct({
    id,
    name: input.name?.trim() || "Untitled product",
    ...(input.nameAr !== undefined ? { nameAr: input.nameAr } : {}),
    categoryId: input.categoryId || "solar-panels",
    ...(input.brandId !== undefined ? { brandId: input.brandId } : {}),
    ...(input.model !== undefined ? { model: input.model } : {}),
    ...(input.sku !== undefined ? { sku: input.sku } : {}),
    ...(input.subcategory !== undefined ? { subcategory: input.subcategory } : {}),
    summary: input.summary?.trim() || "",
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.descriptionAr !== undefined ? { descriptionAr: input.descriptionAr } : {}),
    specs: input.specs ?? previous?.specs ?? [],
    specifications: input.specifications ?? previous?.specifications ?? {},
    ...(input.price !== undefined ? { price: input.price } : {}),
    isDeal: input.isDeal ?? previous?.isDeal ?? false,
    ...(input.dealPrice !== undefined
      ? { dealPrice: input.dealPrice }
      : previous?.dealPrice !== undefined
        ? { dealPrice: previous.dealPrice }
        : {}),
    dealBadge:
      input.dealBadge !== undefined
        ? input.dealBadge.trim() || "DEAL"
        : previous?.dealBadge || "DEAL",
    ...(input.salePrice !== undefined ? { salePrice: input.salePrice } : {}),
    ...(input.wholesalePrice !== undefined ? { wholesalePrice: input.wholesalePrice } : {}),
    ...(input.priceUnit !== undefined ? { priceUnit: input.priceUnit } : {}),
    currency: input.currency || "PKR",
    contactForPrice: input.contactForPrice ?? false,
    showPrice: input.showPrice ?? true,
    status: input.status || "draft",
    featured: input.featured ?? false,
    stock: input.stock ?? 0,
    ...(input.hasVariants !== undefined
      ? { hasVariants: input.hasVariants }
      : previous?.hasVariants !== undefined
        ? { hasVariants: previous.hasVariants }
        : {}),
    ...(input.optionGroups !== undefined
      ? { optionGroups: input.optionGroups }
      : previous?.optionGroups !== undefined
        ? { optionGroups: previous.optionGroups }
        : {}),
    ...(input.variants !== undefined
      ? { variants: input.variants }
      : previous?.variants !== undefined
        ? { variants: previous.variants }
        : {}),
    lowStock: input.lowStock ?? 5,
    image: input.image || "",
    gallery: input.gallery ?? [],
    alt: input.alt || input.name || "Reinvent Energies product",
    tags: input.tags ?? [],
    slug: slugify(input.slug || input.name || id),
  });

  if (product.isDeal && !getDealPricing(product)) {
    throw new ProductValidationError(
      "A deal needs a valid deal price lower than the regular price.",
    );
  }
  if (product.hasVariants) {
    const optionNames = (product.optionGroups ?? []).map((group) => group.name.trim());
    if (
      !optionNames.length ||
      optionNames.some((name, index) => !name || !product.optionGroups?.[index]?.values.length) ||
      new Set(optionNames).size !== optionNames.length
    ) {
      throw new ProductValidationError("Variant option groups need unique, non-empty names.");
    }
    if (
      !product.variants?.length ||
      product.variants.some(
        (variant) =>
          variant.price <= 0 ||
          variant.stock < 0 ||
          (product.optionGroups ?? []).some((group) => {
            const value = variant.options[group.name];
            return !value || !group.values.includes(value);
          }) ||
          (variant.dealPrice !== undefined &&
            (variant.dealPrice <= 0 || variant.dealPrice >= variant.price)),
      )
    ) {
      throw new ProductValidationError(
        "Each variant needs a valid price, non-negative stock, and valid option values and deal price.",
      );
    }
  }

  if (existingId) {
    store.products = store.products.map((entry) => (entry.id === existingId ? product : entry));
  } else {
    store.products.unshift(product);
  }
  store.activity.unshift({
    id: randomUUID(),
    actor: "Administrator",
    action: `${existingId ? "Updated" : "Created"} product: ${product.name}`,
    createdAt: now.toISOString(),
  });
  await writeStore(store);
  return product;
}
